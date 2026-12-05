
// ESPERAR A QUE CARGUE EL HTML
document.addEventListener("DOMContentLoaded", function () {

    // ELEMENTOS DEL HTML
    const modal = document.getElementById("modalMedicamento");
    const formulario = document.getElementById("formMedicamento");
    const cerrar = document.getElementById("cerrarModal");

    // ARREGLOS PARA GUARDAR LA INFORMACION
    let medicamentos = [];
    let historial = [];
    let tomasRealizadas = [];

    // IDENTIFICAR EL MEDICAMENTO QUE SE EDITA
    let editandoId = null;

    // SOLICITAR PERMISO PARA NOTIFICACIONES
    async function solicitarNotificaciones() {

        if (!("Notification" in window)) {
            alert("Tu navegador no permite notificaciones.");
            return;
        }

        if (Notification.permission === "default") {
            await Notification.requestPermission();
        }

        if (Notification.permission === "granted") {
            console.log("Notificaciones activadas.");
        } else {
            alert("No activaste las notificaciones del navegador.");
        }
    }

    // CONVERTIR LA FRECUENCIA A MILISEGUNDOS
    function convertirFrecuencia(frecuencia) {

        const texto = frecuencia.toLowerCase().trim();

        const resultado = texto.match(
            /^(\d+(?:[.,]\d+)?)\s*(minuto|minutos|min|hora|horas|h)$/i
        );

        if (!resultado) {
            return null;
        }

        const cantidad = Number(resultado[1].replace(",", "."));
        const unidad = resultado[2];

        if (cantidad <= 0) {
            return null;
        }

        if (unidad.startsWith("min")) {
            return cantidad * 60 * 1000;
        }

        return cantidad * 60 * 60 * 1000;
    }

    // CREAR FECHA Y HORA DE LA PRIMERA TOMA
    function crearFechaInicial(fecha, hora) {

        const partesFecha = fecha.split("-");
        const partesHora = hora.split(":");

        return new Date(
            Number(partesFecha[0]),
            Number(partesFecha[1]) - 1,
            Number(partesFecha[2]),
            Number(partesHora[0]),
            Number(partesHora[1])
        );
    }

    // CALCULAR LA PROXIMA TOMA
    function calcularProximaToma(med) {

        const intervalo = convertirFrecuencia(med.frecuencia);

        if (!intervalo) {
            return null;
        }

        let siguiente = crearFechaInicial(med.inicio, med.hora);
        const ahora = new Date();

        // Avanzar hasta encontrar una toma futura
        while (siguiente <= ahora) {
            siguiente = new Date(siguiente.getTime() + intervalo);
        }

        return siguiente;
    }

    // FORMATO DE FECHA Y HORA
    function formatoFecha(fecha) {
        return fecha.toLocaleString("es-MX", {
            dateStyle: "short",
            timeStyle: "short"
        });
    }

    // ABRIR VENTANA PARA AGREGAR MEDICAMENTO
    document.querySelectorAll(".btn-agregar").forEach(boton => {

        boton.addEventListener("click", function () {

            editandoId = null;
            formulario.reset();

            modal.querySelector("h2").textContent =
                "Agregar medicamento";

            modal.style.display = "flex";
        });
    });

    // CERRAR VENTANA
    cerrar.addEventListener("click", function () {
        modal.style.display = "none";
    });

    // CERRAR AL PRESIONAR FUERA DE LA VENTANA
    modal.addEventListener("click", function (evento) {

        if (evento.target === modal) {
            modal.style.display = "none";
        }
    });

    // REGISTRAR O EDITAR MEDICAMENTOS
    formulario.addEventListener("submit", async function (evento) {

        evento.preventDefault();

        const datos = new FormData(formulario);

        const frecuencia = datos.get("frecuencia").trim();
        const intervalo = convertirFrecuencia(frecuencia);

        // COMPROBAR QUE LA FRECUENCIA SEA CORRECTA
        if (!intervalo) {
            alert("Escribe una frecuencia válida. Ejemplo: 1 minuto o 8 horas.");
            return;
        }

        const inicio = datos.get("fecha_inicio");
        const fin = datos.get("fecha_fin");

        if (fin && fin < inicio) {
            alert("La fecha de finalización no puede ser anterior al inicio.");
            return;
        }

        const medicamento = {

            id: editandoId !== null ? editandoId : Date.now(),

            nombre: datos.get("nombre").trim(),
            dosis: datos.get("dosis").trim(),
            inicio: inicio,
            fin: fin,
            frecuencia: frecuencia,
            hora: datos.get("hora"),

            proximaToma: null,
            ultimaToma: null,
            ultimoAviso: null
        };

        // SI SE ESTA EDITANDO
        if (editandoId !== null) {

            const posicion = medicamentos.findIndex(
                med => med.id === editandoId
            );

            if (posicion !== -1) {

                const anterior = medicamentos[posicion];

                medicamento.ultimaToma = anterior.ultimaToma;
                medicamento.proximaToma = calcularProximaToma(medicamento);

                medicamentos[posicion] = medicamento;
            }

            historial.push({
                accion: "Medicamento editado",
                nombre: medicamento.nombre,
                fecha: formatoFecha(new Date())
            });

        } else {

            // REGISTRAR MEDICAMENTO NUEVO
            medicamento.proximaToma = calcularProximaToma(medicamento);

            medicamentos.push(medicamento);

            historial.push({
                accion: "Medicamento agregado",
                nombre: medicamento.nombre,
                fecha: formatoFecha(new Date())
            });
        }

        // SOLICITAR PERMISO DE NOTIFICACIONES
        await solicitarNotificaciones();

        editandoId = null;

        actualizarPagina();

        formulario.reset();
        modal.style.display = "none";

        modal.querySelector("h2").textContent =
            "Agregar medicamento";

        alert("Medicamento registrado correctamente.");
    });

    // CREAR TARJETA DE MEDICAMENTO
    function crearTarjeta(med) {

        const tarjeta = document.createElement("div");
        tarjeta.className = "medicamento-card";

        const informacion = document.createElement("div");
        informacion.className = "medicamento-info";

        const titulo = document.createElement("h3");
        titulo.textContent = "💊 " + med.nombre;

        informacion.appendChild(titulo);

        const datos = [
            "Dosis: " + med.dosis,
            "Frecuencia: " + med.frecuencia,
            "Hora inicial: " + med.hora,
            "Inicio: " + med.inicio,
            "Finalización: " + (med.fin || "Sin fecha definida"),
            "Próxima toma: " + (
                med.proximaToma
                    ? formatoFecha(med.proximaToma)
                    : "No disponible"
            )
        ];

        datos.forEach(texto => {

            const parrafo = document.createElement("p");
            parrafo.textContent = texto;

            informacion.appendChild(parrafo);
        });

        tarjeta.appendChild(informacion);

        // BOTON EDITAR
        const botonEditar = document.createElement("button");

        botonEditar.type = "button";
        botonEditar.textContent = "✏️ Editar";
        botonEditar.className = "btn-editar";

        botonEditar.addEventListener("click", function () {

            editandoId = med.id;

            formulario.nombre.value = med.nombre;
            formulario.dosis.value = med.dosis;
            formulario.fecha_inicio.value = med.inicio;
            formulario.fecha_fin.value = med.fin;
            formulario.frecuencia.value = med.frecuencia;
            formulario.hora.value = med.hora;

            modal.querySelector("h2").textContent =
                "Editar medicamento";

            modal.style.display = "flex";
        });

        // BOTON ELIMINAR
        const botonEliminar = document.createElement("button");

        botonEliminar.type = "button";
        botonEliminar.textContent = "🗑️ Eliminar";
        botonEliminar.className = "btn-eliminar";

        botonEliminar.addEventListener("click", function () {

            if (confirm("¿Deseas eliminar este medicamento?")) {

                medicamentos = medicamentos.filter(
                    item => item.id !== med.id
                );

                tomasRealizadas = tomasRealizadas.filter(
                    item => item.id !== med.id
                );

                historial.push({
                    accion: "Medicamento eliminado",
                    nombre: med.nombre,
                    fecha: formatoFecha(new Date())
                });

                actualizarPagina();
            }
        });

        tarjeta.append(botonEditar, botonEliminar);

        return tarjeta;
    }

    // MOSTRAR MENSAJES CUANDO NO HAY INFORMACION
    function mensajeVacio(contenedor, mensaje) {

        const texto = document.createElement("div");

        texto.className = "mensaje-vacio";
        texto.textContent = mensaje;

        contenedor.appendChild(texto);
    }

    // REGISTRAR UNA TOMA COMO REALIZADA
    function marcarComoTomado(med) {

        const ahora = new Date();

        // COMPROBAR QUE YA LLEGO LA HORA
        if (!med.proximaToma || ahora < med.proximaToma) {
            alert("Todavía no llega la hora de la siguiente toma.");
            return;
        }

        // GUARDAR LA TOMA REALIZADA
        tomasRealizadas.push({
            id: med.id,
            nombre: med.nombre,
            fecha: formatoFecha(ahora)
        });

        med.ultimaToma = ahora;

        // CALCULAR LA SIGUIENTE TOMA
        const intervalo = convertirFrecuencia(med.frecuencia);

        med.proximaToma = new Date(
            med.proximaToma.getTime() + intervalo
        );

        // REGISTRAR EN EL HISTORIAL
        historial.push({
            accion: "Toma marcada como realizada",
            nombre: med.nombre,
            fecha: formatoFecha(ahora)
        });

        actualizarPagina();
    }

    // COMPROBAR SI TERMINO EL TRATAMIENTO
    function tratamientoTerminado(med) {

        if (!med.fin) {
            return false;
        }

        const partes = med.fin.split("-");

        const fechaFin = new Date(
            Number(partes[0]),
            Number(partes[1]) - 1,
            Number(partes[2]),
            23, 59, 59
        );

        return new Date() > fechaFin;
    }

    // REVISAR SI HAY TOMAS PENDIENTES
    function revisarNotificaciones() {

        const ahora = new Date();

        medicamentos.forEach(med => {

            if (
                !med.proximaToma ||
                med.proximaToma > ahora ||
                tratamientoTerminado(med)
            ) {
                return;
            }

            const clave = med.proximaToma.getTime();

            // EVITAR NOTIFICAR DOS VECES LA MISMA TOMA
            if (med.ultimoAviso === clave) {
                return;
            }

            med.ultimoAviso = clave;

            // ENVIAR NOTIFICACION
            if (
                "Notification" in window &&
                Notification.permission === "granted"
            ) {

                new Notification("💊 MedTime - Hora de tu toma", {
                    body: "Es hora de tomar: " + med.nombre +
                        ". Dosis indicada: " + med.dosis,
                    tag: "medtime-" + med.id + "-" + clave
                });

            } else {

                alert(
                    "⏰ Es hora de tu toma: " + med.nombre
                );
            }
        });

        actualizarPagina();
    }

    // ACTUALIZAR TODAS LAS SECCIONES
    function actualizarPagina() {

        const inicio = document.getElementById("listaInicio");
        const lista = document.getElementById("listaMedicamentos");
        const horarios = document.getElementById("listaHorarios");
        const tomas = document.getElementById("listaTomas");
        const listaHistorial = document.getElementById("listaHistorial");

        inicio.innerHTML = "";
        lista.innerHTML = "";
        horarios.innerHTML = "";
        tomas.innerHTML = "";
        listaHistorial.innerHTML = "";

        // MOSTRAR MEDICAMENTOS
        if (medicamentos.length === 0) {

            mensajeVacio(inicio, "Aún no tienes medicamentos registrados.");
            mensajeVacio(lista, "No hay medicamentos registrados.");
            mensajeVacio(horarios, "Aún no hay horarios registrados.");
            mensajeVacio(tomas, "No tienes tomas programadas.");

        } else {

            medicamentos.forEach(med => {

                inicio.appendChild(crearTarjeta(med));
                lista.appendChild(crearTarjeta(med));

                // MOSTRAR HORARIOS
                const tarjetaHorario = document.createElement("div");

                tarjetaHorario.className = "medicamento-card";

                tarjetaHorario.textContent =
                    "⏰ " + med.nombre +
                    " - Próxima toma: " +
                    (med.proximaToma
                        ? formatoFecha(med.proximaToma)
                        : "No disponible");

                horarios.appendChild(tarjetaHorario);

                // MOSTRAR TOMAS
                const tarjetaToma = document.createElement("div");

                tarjetaToma.className = "medicamento-card";

                const titulo = document.createElement("h3");
                titulo.textContent = med.nombre;

                const hora = document.createElement("p");

                const botonToma = document.createElement("button");

                botonToma.type = "button";

                const ahora = new Date();

                const vencida = tratamientoTerminado(med);

                const disponible =
                    med.proximaToma &&
                    ahora >= med.proximaToma &&
                    !vencida;

                if (vencida) {

                    hora.textContent = "Tratamiento finalizado.";
                    botonToma.textContent = "Tratamiento terminado";
                    botonToma.disabled = true;

                } else if (disponible) {

                    hora.textContent = "⏰ ¡Es hora de tu toma!";

                    botonToma.textContent = "Marcar como tomada";
                    botonToma.disabled = false;

                    botonToma.addEventListener("click", function () {
                        marcarComoTomado(med);
                    });

                } else {

                    hora.textContent =
                        "Próxima toma: " +
                        formatoFecha(med.proximaToma);

                    botonToma.textContent = "Toma pendiente";
                    botonToma.disabled = true;
                }

                tarjetaToma.append(titulo, hora, botonToma);

                tomas.appendChild(tarjetaToma);
            });
        }

        // MOSTRAR HISTORIAL
        if (historial.length === 0) {

            mensajeVacio(
                listaHistorial,
                "Aún no hay actividades registradas."
            );

        } else {

            historial.slice().reverse().forEach(item => {

                const tarjeta = document.createElement("div");

                tarjeta.className = "medicamento-card";

                tarjeta.textContent =
                    item.accion + ": " +
                    item.nombre + " - " +
                    item.fecha;

                listaHistorial.appendChild(tarjeta);
            });
        }

        // ACTUALIZAR CONTADORES
        document.getElementById("totalMedicamentos").textContent =
            medicamentos.length;

        const hoy = new Date().toDateString();

        document.getElementById("totalTomas").textContent =
            tomasRealizadas.filter(item => {
                return new Date(
                    item.fecha.replace(",", "")
                ).toDateString() === hoy;
            }).length;

        document.getElementById("totalPendientes").textContent =
            medicamentos.filter(med => {
                return med.proximaToma &&
                    new Date() >= med.proximaToma &&
                    !tratamientoTerminado(med);
            }).length;
    }

    // CAMBIAR ENTRE LAS SECCIONES DEL MENU
    document.querySelectorAll(".sidebar nav a").forEach(enlace => {

        enlace.addEventListener("click", function (evento) {

            evento.preventDefault();

            const destino = this.dataset.seccion;

            document.querySelectorAll(".pagina").forEach(seccion => {
                seccion.hidden = true;
            });

            document.getElementById(destino).hidden = false;

            document.querySelectorAll(".sidebar nav a").forEach(item => {
                item.classList.remove("activo");
            });

            this.classList.add("activo");
        });
    });

    // REVISAR TOMAS CADA SEGUNDO
    setInterval(revisarNotificaciones, 1000);

    // ACTUALIZAR LA PAGINA AL INICIAR
    actualizarPagina();

});
