import { API_PEDIDOS } from "../config/carrito";

// Registra el pedido en la API (que lo guarda en Firebase).
// Solo se mandan: código, nombre, observaciones, y por producto id + cantidad + color.
// Los precios y los nombres los toma la API de su base, no de lo que manda el navegador.
export async function registrarPedido(solicitud) {
  const token = localStorage.getItem("authToken");

  const respuesta = await fetch(API_PEDIDOS, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
    },
    body: JSON.stringify(solicitud),
    keepalive: true,   // el pedido se termina de enviar aunque el cliente cambie de página
  });

  if (!respuesta.ok) {
    const datos = await respuesta.json().catch(() => ({}));
    throw new Error(datos.message || `La API respondió ${respuesta.status}`);
  }

  return respuesta.json();
}
