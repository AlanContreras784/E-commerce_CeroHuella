import "../styles/Carrito.css";
import "../styles/BtnWhatsApp.css";
import 'bootstrap/dist/css/bootstrap.min.css';
import { useContext, useEffect, useRef, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Alert, Button, Form } from "react-bootstrap";
import Swal from "sweetalert2";
import { FaWhatsapp } from "react-icons/fa";
import CarritoCard from "./CarritoCard.jsx";
import { CarritoContext } from "../contexts/CarritoContext.jsx";
import { useAuthContext } from "../contexts/AuthContext.jsx";
import { useProductosContext } from "../contexts/ProductosContext.jsx";
import { registrarPedido } from "../api/pedidos.js";
import { CARRITO_REQUIERE_LOGIN, GUARDAR_PEDIDOS, MAX_URL_WHATSAPP } from "../config/carrito";
import { urlWhatsApp } from "../config/contacto";
import { armarSolicitudPedido, formatoPrecio, generarCodigoPedido, mensajePedido, reconciliarCarrito } from "../utils/pedido";

export default function Carrito() {
    const { user } = useAuthContext();
    const {
        productosCarrito,
        total,
        cambiarCantidad,
        reemplazarCarrito,
        vaciarCarrito,
        limpiarCarrito,
        borrarProductoCarrito,
    } = useContext(CarritoContext);

    const { obtenerProductos } = useProductosContext();

    const [nombre, setNombre] = useState("");
    const [observaciones, setObservaciones] = useState("");
    const [intentoEnviar, setIntentoEnviar] = useState(false);
    const enviando = useRef(false);   // evita que un doble clic genere dos pedidos

    const [avisos, setAvisos] = useState([]);   // cambios de precio o productos que ya no están

    const nombreValido = nombre.trim().length >= 2;

    // Se guardan en "refs" para usar siempre lo más nuevo sin volver a disparar la verificación
    const carritoActual = useRef(productosCarrito);
    const traerProductos = useRef(obtenerProductos);
    const reemplazar = useRef(reemplazarCarrito);
    const ultimaVerificacion = useRef(0);
    useEffect(() => {
        carritoActual.current = productosCarrito;
        traerProductos.current = obtenerProductos;
        reemplazar.current = reemplazarCarrito;
    });

    // ---------- Verificar precios con los de la tienda ----------
    // Se hace al abrir el carrito y cada vez que el cliente vuelve a la pestaña (con 1 minuto de espera entre una y otra).
    // Si algo falla (sin internet, API caída), el carrito queda como está y no se bloquea nada.
    useEffect(() => {
        async function verificarPrecios() {
            if (carritoActual.current.length === 0) return;
            ultimaVerificacion.current = Date.now();
            try {
                const catalogo = await traerProductos.current();
                // Si no llegó una lista de productos, no se toca el carrito (no se borra nada por error)
                if (!Array.isArray(catalogo) || catalogo.length === 0) return;

                const { productos, cambios } = reconciliarCarrito(carritoActual.current, catalogo);
                if (cambios.length > 0) {
                    reemplazar.current(productos);
                    setAvisos((anteriores) => [...anteriores, ...cambios]);
                }
            } catch (error) {
                console.error("No se pudieron verificar los precios del carrito:", error);
            }
        }

        verificarPrecios();

        const alVolver = () => {
            if (document.visibilityState === "visible" && Date.now() - ultimaVerificacion.current > 60000) {
                verificarPrecios();
            }
        };
        document.addEventListener("visibilitychange", alVolver);
        return () => document.removeEventListener("visibilitychange", alVolver);
    }, []);

    function enviarPedido() {
        // Falta el nombre: no se envía nada y se marca el campo
        if (!nombreValido) {
            setIntentoEnviar(true);
            return;
        }
        if (enviando.current) return;

        // Cada envío es un pedido nuevo, con su propio código
        const codigo = generarCodigoPedido();
        const datos = {
            codigo,
            productos: productosCarrito,
            total,
            nombre: nombre.trim(),
            observaciones: observaciones.trim(),
            usuario: user,
        };
        const url = urlWhatsApp(mensajePedido(datos));

        // Pedido demasiado largo para un solo mensaje
        if (url.length > MAX_URL_WHATSAPP) {
            Swal.fire({
                icon: "warning",
                title: "El pedido es muy largo",
                text: "No entra en un solo mensaje de WhatsApp. Enviá el pedido en dos partes: primero una parte, y después de vaciar el carrito, la otra.",
            });
            return;
        }

        enviando.current = true;
        setTimeout(() => { enviando.current = false; }, 3000);

        // 1) Se abre WhatsApp con el pedido (tiene que ir primero y sin esperar, o el navegador bloquea la ventana)
        window.open(url, "_blank", "noopener,noreferrer");

        // 2) Se registra el pedido en la API (que lo guarda en Firebase). Si falla, el cliente igual sigue:
        //    el pedido le llega a la tienda por WhatsApp.
        if (GUARDAR_PEDIDOS) {
            registrarPedido(armarSolicitudPedido(datos)).catch((error) =>
                console.error("No se pudo registrar el pedido:", error)
            );
        }

        // 3) Al volver a la página, se pregunta si ya se envió para vaciar el carrito
        setTimeout(() => {
            Swal.fire({
                icon: "question",
                title: `¿Ya enviaste el pedido N° ${codigo}?`,
                text: "Tu pedido recién queda hecho cuando lo enviás desde WhatsApp. Si ya lo enviaste, podés vaciar el carrito.",
                showCancelButton: true,
                confirmButtonText: "Sí, vaciar carrito",
                cancelButtonText: "Todavía no",
            }).then((resultado) => {
                if (resultado.isConfirmed) limpiarCarrito();
            });
        }, 1000);
    }

    // Aviso de precios actualizados / productos que ya no están
    const avisoPrecios = avisos.length > 0 && (
        <Alert variant="warning" dismissible onClose={() => setAvisos([])} className="carrito-avisos">
            <strong>Actualizamos tu carrito con los precios y productos de hoy:</strong>
            <ul className="mb-0 mt-2">
                {avisos.map((aviso, indice) => (
                    <li key={indice}>
                        {aviso.tipo === "precio"
                            ? <><strong>{aviso.nombre}</strong>: antes $ {formatoPrecio(aviso.antes)}, ahora $ {formatoPrecio(aviso.ahora)}</>
                            : <><strong>{aviso.nombre}</strong> ya no está disponible y lo sacamos de tu carrito.</>}
                    </li>
                ))}
            </ul>
        </Alert>
    );

    if (CARRITO_REQUIERE_LOGIN && !user) {
        return <Navigate to='/login' replace />;
    }

    // ---------- Carrito vacío ----------
    if (productosCarrito.length === 0) {
        return (
            <div className="carrito-pagina">
                {avisoPrecios}
                <div className="carrito-vacio">
                    <h1 className="fs-3 fst-italic">Tu carrito está vacío</h1>
                    <p>Agregá productos para armar tu pedido.</p>
                    <Link to="/productos">
                        <Button variant="success">Ver productos</Button>
                    </Link>
                </div>
            </div>
        );
    }

    return (
        <div className="carrito-pagina">
            <h1 className="fs-3 fst-italic text-center mb-4">MI CARRITO</h1>

            {avisoPrecios}

            <div className="carrito-contenedor">
                {/* ---------- Productos ---------- */}
                <section className="carrito-lista" aria-label="Productos del carrito">
                    {productosCarrito.map((producto) => (
                        <CarritoCard
                            key={producto.clave}
                            producto={producto}
                            onBorrar={borrarProductoCarrito}
                            onCambiarCantidad={cambiarCantidad}
                        />
                    ))}
                </section>

                {/* ---------- Resumen y envío del pedido ---------- */}
                <aside className="carrito-resumen" aria-label="Resumen del pedido">
                    <div className="carrito-total">
                        <span>Total</span>
                        <span>$ {formatoPrecio(total)}</span>
                    </div>

                    <Form noValidate onSubmit={(e) => e.preventDefault()}>
                        <Form.Group className="mb-3" controlId="pedido-nombre">
                            <Form.Label>Tu nombre (obligatorio)</Form.Label>
                            <Form.Control
                                type="text"
                                autoComplete="name"
                                maxLength={80}
                                value={nombre}
                                onChange={(e) => setNombre(e.target.value)}
                                isInvalid={intentoEnviar && !nombreValido}
                                placeholder="Nombre y apellido"
                            />
                            <Form.Control.Feedback type="invalid">
                                Escribí tu nombre para enviar el pedido.
                            </Form.Control.Feedback>
                        </Form.Group>

                        <Form.Group className="mb-3" controlId="pedido-observaciones">
                            <Form.Label>Observaciones (opcional)</Form.Label>
                            <Form.Control
                                as="textarea"
                                rows={3}
                                maxLength={300}
                                value={observaciones}
                                onChange={(e) => setObservaciones(e.target.value)}
                                placeholder="Zona, horario de retiro, consultas..."
                            />
                        </Form.Group>
                    </Form>

                    <p className="carrito-privacidad">
                        Guardamos tu nombre y tus observaciones para gestionar tu pedido. Cuando nos escribís por
                        WhatsApp recibimos tu número, y puede quedar anotado junto a tu pedido solo para responderte.{" "}
                        <Link to="/privacidad">Política de privacidad</Link>
                    </p>

                    <Button
                        type="button"
                        variant=""
                        className="btn-whatsapp carrito-cta d-flex align-items-center justify-content-center gap-2"
                        onClick={enviarPedido}
                    >
                        <FaWhatsapp size={22} /> Enviar pedido por WhatsApp
                    </Button>

                    <p className="carrito-aviso">
                        El pago y la entrega se acuerdan por WhatsApp. Los precios y la
                        disponibilidad se confirman al responderte.
                    </p>

                    <div className="carrito-acciones">
                        <Link to="/productos" className="btn btn-outline-success">Seguir comprando</Link>
                        <Button variant="outline-danger" onClick={vaciarCarrito}>Vaciar carrito</Button>
                    </div>
                </aside>
            </div>
        </div>
    );
}
