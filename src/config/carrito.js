// Opciones del carrito

// true: hay que iniciar sesión para ver el carrito. false: cualquiera puede armar su pedido.
export const CARRITO_REQUIERE_LOGIN = false;

// Nombre con el que se guarda el carrito en el navegador (así no se pierde al recargar la página)
export const CLAVE_ALMACENAMIENTO = "carrito-cero-huella";

// Largo máximo del link de WhatsApp. Si el pedido es más largo, se avisa en lugar de mandarlo cortado.
export const MAX_URL_WHATSAPP = 3500;

// true: cada pedido enviado por WhatsApp también se registra en la API (que lo guarda en Firebase)
export const GUARDAR_PEDIDOS = true;

// Dirección de la API de pedidos (la misma API que usan los productos)
export const API_PEDIDOS = "https://api-productos-usuarios-node.vercel.app/api/pedidos";
//export const API_PEDIDOS = "http://localhost:4000/api/pedidos";   // para probar en tu computadora
