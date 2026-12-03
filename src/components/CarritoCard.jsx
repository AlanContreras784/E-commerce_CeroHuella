import "../styles/Carrito.css";
import { formatoPrecio, subtotalDe } from "../utils/pedido";

function CarritoCard({ producto, onBorrar, onCambiarCantidad }) {
    return (
        <article className="carrito-card">
            <img
                loading="lazy"
                className="carrito-image"
                src={producto.imagen}
                alt={producto.name}
            />

            <div className="carrito-info">
                <h4 className="carrito-titulo fs-5">{producto.name}</h4>
                {producto.color && <span className="carrito-color">Color: {producto.color}</span>}
                <span className="carrito-unitario">$ {formatoPrecio(producto.price)} c/u</span>
            </div>

            <div className="carrito-cantidad" role="group" aria-label={`Cantidad de ${producto.name}`}>
                <button
                    type="button"
                    className="btn btn-light btn-sm"
                    aria-label="Restar uno"
                    disabled={producto.cantidad <= 1}
                    onClick={() => onCambiarCantidad(producto.clave, producto.cantidad - 1)}
                >-</button>
                <span aria-live="polite">{producto.cantidad}</span>
                <button
                    type="button"
                    className="btn btn-light btn-sm"
                    aria-label="Sumar uno"
                    onClick={() => onCambiarCantidad(producto.clave, producto.cantidad + 1)}
                >+</button>
            </div>

            <div className="carrito-subtotal">
                <span>Subtotal</span>
                <strong>$ {formatoPrecio(subtotalDe(producto))}</strong>
            </div>

            <button
                type="button"
                className="btn btn-outline-danger carrito-borrar"
                aria-label={`Quitar ${producto.name} del carrito`}
                onClick={() => onBorrar(producto.clave)}
            >
                <i className="fa-solid fa-trash"></i>
            </button>
        </article>
    );
}

export default CarritoCard;
