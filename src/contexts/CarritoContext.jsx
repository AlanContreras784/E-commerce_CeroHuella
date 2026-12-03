import { createContext, useState, useEffect, useCallback, useMemo } from "react";
import { dispararSweetAlertBasico } from "../assets/SweetAlert";
import Swal from "sweetalert2";
import { CLAVE_ALMACENAMIENTO } from "../config/carrito";
import { redondear } from "../utils/pedido";

// Siempre pasar un valor inicial seguro
export const CarritoContext = createContext(null);

// Un mismo producto en dos colores distintos son dos líneas distintas del carrito
const claveDe = (producto) => `${producto.id}|${producto.color ?? ""}`;

// Recupera el carrito guardado en el navegador (si hay y es válido)
function leerCarritoGuardado() {
  try {
    const guardado = JSON.parse(localStorage.getItem(CLAVE_ALMACENAMIENTO));
    return Array.isArray(guardado)
      ? guardado.filter((p) => p && p.id && p.clave && p.cantidad > 0)
      : [];
  } catch {
    return [];
  }
}

export function CarritoProvider({ children }) {

  const [productosCarrito, setProductosCarrito] = useState(leerCarritoGuardado);

  // Cada cambio del carrito se guarda en el navegador
  useEffect(() => {
    try {
      localStorage.setItem(CLAVE_ALMACENAMIENTO, JSON.stringify(productosCarrito));
    } catch {
      // si el navegador no deja guardar, el carrito igual funciona mientras la página está abierta
    }
  }, [productosCarrito]);

  // ----------- AGREGAR PRODUCTO -----------
  const agregarAlCarrito = useCallback((producto) => {
    const clave = claveDe(producto);
    const cantidad = Math.max(1, Number(producto.cantidad) || 1);

    setProductosCarrito((prevCarrito) => {
      const existe = prevCarrito.some((p) => p.clave === clave);

      if (existe) {
        return prevCarrito.map((p) =>
          p.clave === clave ? { ...p, cantidad: p.cantidad + cantidad } : p
        );
      }

      return [...prevCarrito, { ...producto, clave, cantidad }];
    });
  }, []);

  // ----------- CAMBIAR CANTIDAD -----------
  const cambiarCantidad = useCallback((clave, cantidad) => {
    setProductosCarrito((prev) =>
      prev.map((p) => (p.clave === clave ? { ...p, cantidad: Math.max(1, cantidad) } : p))
    );
  }, []);

  // ----------- REEMPLAZAR CARRITO (por ejemplo, con los precios actualizados) -----------
  const reemplazarCarrito = useCallback((nuevoCarrito) => setProductosCarrito(nuevoCarrito), []);

  // ----------- VACIAR CARRITO (con aviso) -----------
  const vaciarCarrito = useCallback(() => {
    dispararSweetAlertBasico(
      "Carrito Vacío",
      "El carrito fue vaciado con éxito",
      "error",
      "Cerrar"
    );
    setProductosCarrito([]);
  }, []);

  // ----------- VACIAR CARRITO (sin aviso) -----------
  const limpiarCarrito = useCallback(() => setProductosCarrito([]), []);

  // ----------- BORRAR PRODUCTO -----------
  const borrarProductoCarrito = useCallback((clave) => {

    const swalWithBootstrapButtons = Swal.mixin({
      customClass: {
        confirmButton: "btn btn-success",
        cancelButton: "btn btn-danger",
      },
      buttonsStyling: false,
    });

    swalWithBootstrapButtons
      .fire({
        title: "¿Estás seguro?",
        text: "¿Quieres eliminar este producto del carrito?",
        icon: "warning",
        showCancelButton: true,
        confirmButtonText: "Sí, eliminar",
        cancelButtonText: "Cancelar",
        reverseButtons: true,
      })
      .then((result) => {
        if (result.isConfirmed) {
          swalWithBootstrapButtons.fire({
            title: "Eliminado",
            text: "El producto fue eliminado del carrito.",
            icon: "success",
          });

          setProductosCarrito((prev) => prev.filter((p) => p.clave !== clave));

        } else if (result.dismiss === Swal.DismissReason.cancel) {
          swalWithBootstrapButtons.fire({
            title: "Cancelado",
            text: "El producto no fue eliminado :)",
            icon: "error",
          });
        }
      });

  }, []);

  // Total a pagar del carrito
  const total = useMemo(
    () => redondear(productosCarrito.reduce((suma, p) => suma + p.price * p.cantidad, 0)),
    [productosCarrito]
  );

  return (
    <CarritoContext.Provider
      value={{
        productosCarrito,
        total,
        agregarAlCarrito,
        cambiarCantidad,
        reemplazarCarrito,
        vaciarCarrito,
        limpiarCarrito,
        borrarProductoCarrito,
      }}
    >
      {children}
    </CarritoContext.Provider>
  );
}
