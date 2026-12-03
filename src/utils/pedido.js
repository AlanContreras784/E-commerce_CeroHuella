// Cuentas y mensaje del pedido del carrito
import { precioFinal } from "./precios";

export const redondear = (numero) => Math.round(numero * 100) / 100;

// 8000 -> "8000"   |   6022.25 -> "6022.25"
export const formatoPrecio = (numero) => {
  const redondeado = redondear(Number(numero) || 0);
  return Number.isInteger(redondeado) ? String(redondeado) : redondeado.toFixed(2);
};

export const subtotalDe = (producto) => redondear(producto.price * producto.cantidad);

// Texto que llega por WhatsApp con todo el pedido
export function mensajePedido({ productos, total, nombre, observaciones, codigo }) {
  const lineas = [`Hola! Quisiera hacer este pedido${codigo ? ` (N° ${codigo})` : ""}:`, ""];

  productos.forEach((producto, indice) => {
    const color = producto.color ? ` (${producto.color})` : "";
    lineas.push(
      `${indice + 1}. ${producto.name}${color} x${producto.cantidad} - $ ${formatoPrecio(producto.price)} c/u = $ ${formatoPrecio(subtotalDe(producto))}`
    );
  });

  lineas.push("", `*Total: $ ${formatoPrecio(total)}*`);
  if (nombre) lineas.push("", `Nombre: ${nombre}`);
  if (observaciones) lineas.push(`Observaciones: ${observaciones}`);
  lineas.push("", "¿Me confirman disponibilidad, forma de pago y entrega?");

  return lineas.join("\n");
}

// Código corto para identificar el pedido (sin letras ni números que se confunden: 0/O, 1/I)
const ALFABETO = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";

export function generarCodigoPedido(largo = 6) {
  const azar = new Uint32Array(largo);
  crypto.getRandomValues(azar);
  return Array.from(azar, (n) => ALFABETO[n % ALFABETO.length]).join("");
}

// Lo que se le manda a la API para registrar el pedido.
// No lleva precios ni nombres de producto: la API los toma de su base.
export function armarSolicitudPedido({ codigo, productos, total, nombre, observaciones }) {
  return {
    codigo,
    nombre,
    observaciones,
    productos: productos.map((p) => ({ id: p.id, cantidad: p.cantidad, color: p.color ?? "" })),
    totalCliente: total,   // el total que vio el cliente; la API lo compara con el real
  };
}

// Compara el carrito con los productos actuales de la tienda.
// Devuelve el carrito con los precios al día y la lista de cambios, para avisarle al cliente.
export function reconciliarCarrito(productos, catalogo) {
  const porId = new Map(catalogo.map((producto) => [producto.id, producto]));
  const cambios = [];
  const vigentes = [];

  productos.forEach((linea) => {
    const actual = porId.get(linea.id);
    const precio = actual ? precioFinal(actual) : 0;

    // El producto ya no existe (o quedó sin precio): sale del carrito
    if (!actual || !(precio > 0)) {
      cambios.push({ tipo: "eliminado", nombre: linea.name });
      return;
    }

    if (Math.abs(precio - linea.price) > 0.001) {
      cambios.push({ tipo: "precio", nombre: linea.name, antes: linea.price, ahora: precio });
    }

    vigentes.push({ ...linea, price: precio, name: actual.name ?? linea.name });
  });

  return { productos: vigentes, cambios };
}
