import { useCallback, useEffect, useMemo, useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { Alert, Badge, Button, Form, Spinner, Table } from "react-bootstrap";
import "../styles/PedidosAdmin.css";
import "../styles/BtnWhatsApp.css";
import { useAuthContext } from "../contexts/AuthContext.jsx";
import { API_PEDIDOS } from "../config/carrito";
import { formatoPrecio } from "../utils/pedido";

const ESTADOS = [
    { id: "pendiente", nombre: "Pendiente", color: "warning" },
    { id: "confirmado", nombre: "Confirmado", color: "primary" },
    { id: "entregado", nombre: "Entregado", color: "success" },
    { id: "cancelado", nombre: "Cancelado", color: "secondary" },
];

const datosEstado = (id) => ESTADOS.find((e) => e.id === id) ?? { id, nombre: id, color: "dark" };

const cabeceras = () => ({
    "Content-Type": "application/json",
    Authorization: `Bearer ${localStorage.getItem("authToken")}`,
});

const fechaLegible = (iso) =>
    iso ? new Date(iso).toLocaleString("es-AR", { dateStyle: "short", timeStyle: "short" }) : "-";

// Teléfono del cliente: lo anota la persona administradora, copiándolo del chat de WhatsApp
function TelefonoPedido({ pedido, onGuardar }) {
    const guardado = pedido.telefono ?? "";
    const [valor, setValor] = useState(guardado);
    const [guardando, setGuardando] = useState(false);
    const [mensaje, setMensaje] = useState(null);   // { tipo: "ok" | "error", texto }

    async function guardar() {
        setGuardando(true);
        setMensaje(null);
        try {
            const normalizado = await onGuardar(pedido.codigo, valor);
            setValor(normalizado);
            setMensaje({ tipo: "ok", texto: normalizado ? "Teléfono guardado." : "Teléfono borrado." });
        } catch (e) {
            setMensaje({ tipo: "error", texto: e.message });
        } finally {
            setGuardando(false);
        }
    }

    // El enlace al chat solo se arma si el número está completo, con código de país (empieza con +)
    const enlaceChat = guardado.startsWith("+") ? `https://wa.me/${guardado.slice(1)}` : null;

    return (
        <div className="pedido-telefono">
            <Form.Label htmlFor={`telefono-${pedido.codigo}`} className="mb-1">
                <strong>Teléfono del cliente</strong> (opcional)
            </Form.Label>
            <div className="pedido-telefono__fila">
                <Form.Control
                    id={`telefono-${pedido.codigo}`}
                    type="tel"
                    inputMode="tel"
                    size="sm"
                    maxLength={30}
                    placeholder="Ej: +54 9 11 2345 6789"
                    value={valor}
                    onChange={(e) => setValor(e.target.value)}
                />
                <Button size="sm" variant="success" disabled={guardando || valor.trim() === guardado} onClick={guardar}>
                    {guardando ? "Guardando..." : "Guardar"}
                </Button>
                {enlaceChat && (
                    <Button as="a" size="sm" variant="" className="btn-whatsapp" href={enlaceChat} target="_blank" rel="noopener noreferrer">
                        Abrir chat
                    </Button>
                )}
            </div>
            <small className="d-block text-muted mt-1">
                Copialo del chat de WhatsApp cuando el cliente te escriba. Solo se usa para responder este pedido.
            </small>
            {mensaje && (
                <small className={mensaje.tipo === "ok" ? "text-success" : "text-danger"} role="status">
                    {mensaje.texto}
                </small>
            )}
        </div>
    );
}

export default function PedidosAdmin() {
    const { admin } = useAuthContext();

    // Al recargar la página, "admin" tarda un instante en recuperarse: se mira también lo guardado en el navegador.
    // Esto solo decide qué se muestra; el permiso de verdad lo controla la API con el token.
    const esAdmin =
        admin ||
        (!!localStorage.getItem("authToken") &&
            localStorage.getItem("userEmail") === import.meta.env.VITE_ADMIN);

    const [pedidos, setPedidos] = useState([]);
    const [cargando, setCargando] = useState(true);
    const [error, setError] = useState(null);             // { tipo: "permiso" | "red", mensaje }
    const [errorCambio, setErrorCambio] = useState(null);
    const [guardando, setGuardando] = useState(null);     // código del pedido que se está actualizando
    const [filtroEstado, setFiltroEstado] = useState("todos");
    const [busqueda, setBusqueda] = useState("");
    const [abierto, setAbierto] = useState(null);         // código del pedido con el detalle desplegado

    const cargar = useCallback(async () => {
        setCargando(true);
        setError(null);
        try {
            const respuesta = await fetch(`${API_PEDIDOS}?limite=200`, { headers: cabeceras() });

            if (respuesta.status === 401 || respuesta.status === 403) {
                setError({ tipo: "permiso" });
                return;
            }
            if (!respuesta.ok) throw new Error(`La API respondió ${respuesta.status}`);

            const datos = await respuesta.json();
            setPedidos(Array.isArray(datos.payload) ? datos.payload : []);
        } catch (e) {
            setError({ tipo: "red", mensaje: e.message });
        } finally {
            setCargando(false);
        }
    }, []);

    useEffect(() => {
        if (esAdmin) cargar();
    }, [esAdmin, cargar]);

    async function cambiarEstado(codigo, nuevoEstado) {
        const anterior = pedidos.find((p) => p.codigo === codigo)?.estado;
        const poner = (estado) =>
            setPedidos((prev) => prev.map((p) => (p.codigo === codigo ? { ...p, estado } : p)));

        poner(nuevoEstado);          // se ve el cambio enseguida...
        setErrorCambio(null);
        setGuardando(codigo);
        try {
            const respuesta = await fetch(`${API_PEDIDOS}/${codigo}`, {
                method: "PATCH",
                headers: cabeceras(),
                body: JSON.stringify({ estado: nuevoEstado }),
            });
            if (!respuesta.ok) {
                const datos = await respuesta.json().catch(() => ({}));
                throw new Error(datos.message || `La API respondió ${respuesta.status}`);
            }
        } catch (e) {
            poner(anterior);         // ...y si la API lo rechaza, vuelve al estado anterior
            setErrorCambio(`No se pudo cambiar el estado del pedido ${codigo}: ${e.message}`);
        } finally {
            setGuardando(null);
        }
    }

    // Guarda el teléfono en la API. Devuelve el número ya normalizado (sin espacios ni guiones)
    async function guardarTelefono(codigo, telefono) {
        const respuesta = await fetch(`${API_PEDIDOS}/${codigo}`, {
            method: "PATCH",
            headers: cabeceras(),
            body: JSON.stringify({ telefono }),
        });
        const datos = await respuesta.json().catch(() => ({}));
        if (!respuesta.ok) throw new Error(datos.message || `La API respondió ${respuesta.status}`);

        const guardado = datos.payload?.telefono ?? "";
        setPedidos((prev) => prev.map((p) => (p.codigo === codigo ? { ...p, telefono: guardado } : p)));
        return guardado;
    }

    // Cantidad de pedidos por estado (para los botones de filtro)
    const cantidades = useMemo(() => {
        const cuenta = { todos: pedidos.length };
        ESTADOS.forEach((e) => { cuenta[e.id] = pedidos.filter((p) => p.estado === e.id).length; });
        return cuenta;
    }, [pedidos]);

    const visibles = useMemo(() => {
        const texto = busqueda.trim().toLowerCase();
        return pedidos.filter((p) => {
            if (filtroEstado !== "todos" && p.estado !== filtroEstado) return false;
            if (!texto) return true;
            return [p.codigo, p.nombre, p.usuario, p.telefono].some((campo) => String(campo ?? "").toLowerCase().includes(texto));
        });
    }, [pedidos, filtroEstado, busqueda]);

    if (!esAdmin) {
        return <Navigate to="/login" replace />;
    }

    return (
        <div className="pedidos-pagina">
            <div className="pedidos-contenedor">
                <div className="pedidos-titulo">
                    <h1 className="fs-3 fst-italic m-0">PEDIDOS</h1>
                    <Button variant="outline-success" size="sm" onClick={cargar} disabled={cargando}>
                        {cargando ? "Actualizando..." : "Actualizar"}
                    </Button>
                </div>

                {error?.tipo === "permiso" && (
                    <Alert variant="danger">
                        No tenés permiso para ver los pedidos, o tu sesión venció.{" "}
                        <Link to="/login">Iniciá sesión de nuevo</Link> con la cuenta de administrador.
                    </Alert>
                )}
                {error?.tipo === "red" && (
                    <Alert variant="danger">No se pudieron cargar los pedidos ({error.mensaje}). Probá con "Actualizar".</Alert>
                )}
                {errorCambio && (
                    <Alert variant="warning" dismissible onClose={() => setErrorCambio(null)}>{errorCambio}</Alert>
                )}

                {/* ---------- Filtros ---------- */}
                {!error && (
                    <>
                        <div className="pedidos-filtros" role="group" aria-label="Filtrar por estado">
                            {[{ id: "todos", nombre: "Todos" }, ...ESTADOS].map((estado) => (
                                <Button
                                    key={estado.id}
                                    size="sm"
                                    variant={filtroEstado === estado.id ? "success" : "outline-success"}
                                    onClick={() => setFiltroEstado(estado.id)}
                                >
                                    {estado.nombre} ({cantidades[estado.id] ?? 0})
                                </Button>
                            ))}
                        </div>

                        <Form.Control
                            type="search"
                            className="pedidos-buscador"
                            placeholder="Buscar por código, nombre, email o teléfono"
                            aria-label="Buscar pedidos"
                            value={busqueda}
                            onChange={(e) => setBusqueda(e.target.value)}
                        />
                    </>
                )}

                {/* ---------- Lista ---------- */}
                {cargando && pedidos.length === 0 && !error && (
                    <p className="text-center mt-4"><Spinner animation="border" size="sm" /> Cargando pedidos...</p>
                )}

                {!cargando && !error && pedidos.length === 0 && (
                    <p className="pedidos-vacio">Todavía no hay pedidos.</p>
                )}

                {!error && pedidos.length > 0 && visibles.length === 0 && (
                    <p className="pedidos-vacio">No hay pedidos que coincidan con la búsqueda o el filtro.</p>
                )}

                <section aria-label="Lista de pedidos">
                    {visibles.map((pedido) => {
                        const estado = datosEstado(pedido.estado);
                        const desplegado = abierto === pedido.codigo;

                        return (
                            <article
                                key={pedido.codigo}
                                className={`pedido-card pedido-card--${estado.id}`}
                            >
                                <div className="pedido-resumen">
                                    <div className="pedido-principal">
                                        <span className="pedido-codigo">{pedido.codigo}</span>
                                        <span className="pedido-fecha">{fechaLegible(pedido.creado)}</span>
                                    </div>

                                    <div className="pedido-cliente">
                                        <strong>{pedido.nombre}</strong>
                                        {pedido.usuario && <span>{pedido.usuario}</span>}
                                        {pedido.telefono && <span>Tel: {pedido.telefono}</span>}
                                    </div>

                                    <div className="pedido-total">$ {formatoPrecio(pedido.total)}</div>

                                    <Form.Select
                                        size="sm"
                                        className="pedido-estado"
                                        aria-label={`Estado del pedido ${pedido.codigo}`}
                                        value={pedido.estado}
                                        disabled={guardando === pedido.codigo}
                                        onChange={(e) => cambiarEstado(pedido.codigo, e.target.value)}
                                    >
                                        {ESTADOS.map((e) => (
                                            <option key={e.id} value={e.id}>{e.nombre}</option>
                                        ))}
                                    </Form.Select>

                                    <Button
                                        variant="outline-secondary"
                                        size="sm"
                                        aria-expanded={desplegado}
                                        onClick={() => setAbierto(desplegado ? null : pedido.codigo)}
                                    >
                                        {desplegado ? "Ocultar" : "Ver detalle"}
                                    </Button>
                                </div>

                                {pedido.precioDiferente && (
                                    <Badge bg="danger" className="pedido-alerta">
                                        El cliente vio un total distinto al real
                                    </Badge>
                                )}

                                {desplegado && (
                                    <div className="pedido-detalle">
                                        <Table size="sm" responsive className="mb-2">
                                            <thead>
                                                <tr>
                                                    <th>Producto</th>
                                                    <th className="text-end">Cant.</th>
                                                    <th className="text-end">Precio</th>
                                                    <th className="text-end">Subtotal</th>
                                                </tr>
                                            </thead>
                                            <tbody>
                                                {(pedido.productos ?? []).map((linea, indice) => (
                                                    <tr key={`${linea.id}-${indice}`}>
                                                        <td>
                                                            {linea.nombre}
                                                            {linea.color && <small className="d-block text-muted">Color: {linea.color}</small>}
                                                        </td>
                                                        <td className="text-end">{linea.cantidad}</td>
                                                        <td className="text-end">$ {formatoPrecio(linea.precio)}</td>
                                                        <td className="text-end">$ {formatoPrecio(linea.subtotal)}</td>
                                                    </tr>
                                                ))}
                                            </tbody>
                                        </Table>

                                        <p className="mb-1"><strong>Total: $ {formatoPrecio(pedido.total)}</strong></p>
                                        {pedido.precioDiferente && pedido.totalCliente != null && (
                                            <p className="mb-1 text-danger">
                                                El cliente vio $ {formatoPrecio(pedido.totalCliente)} en su carrito.
                                                Aclaralo con él por WhatsApp.
                                            </p>
                                        )}
                                        <p className="mb-0">
                                            <strong>Observaciones:</strong> {pedido.observaciones || "Sin observaciones"}
                                        </p>

                                        <TelefonoPedido pedido={pedido} onGuardar={guardarTelefono} />
                                    </div>
                                )}
                            </article>
                        );
                    })}
                </section>

                {pedidos.length >= 200 && (
                    <p className="pedidos-nota">Se muestran los últimos 200 pedidos.</p>
                )}
            </div>
        </div>
    );
}
