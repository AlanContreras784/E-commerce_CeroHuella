import { Link } from "react-router-dom";
import "../styles/Privacidad.css";
import { RESPONSABLE, FECHA_ACTUALIZACION } from "../config/privacidad";

export default function Privacidad() {
    return (
        <div className="privacidad-pagina">
            <article className="privacidad-contenido">
                <h1 className="fs-3">Política de privacidad</h1>
                <p className="privacidad-actualizacion">Última actualización: {FECHA_ACTUALIZACION}</p>

                <h2>1. Quién es el responsable</h2>
                <p>
                    <strong>{RESPONSABLE.nombre}</strong><br />
                    Domicilio: {RESPONSABLE.domicilio}<br />
                    Contacto: <a href={`mailto:${RESPONSABLE.email}`}>{RESPONSABLE.email}</a>
                </p>

                <h2>2. Qué datos guardamos</h2>
                <ul>
                    <li>
                        <strong>Cuando enviás un pedido:</strong> tu nombre (obligatorio), las observaciones que
                        quieras agregar (opcional), los productos elegidos, el total, un código de pedido y la fecha.
                        Si iniciaste sesión, también tu email.
                    </li>
                    <li>
                        <strong>Tu número de teléfono:</strong> no lo pedimos en el sitio. Lo recibimos cuando nos
                        escribís por WhatsApp para enviar tu pedido, y la persona administradora puede anotarlo
                        junto al pedido, solo para responderte y coordinar el pago y la entrega.
                    </li>
                    <li>
                        <strong>Si te registrás:</strong> los datos que completes en el formulario de registro.
                    </li>
                </ul>

                <h2>3. Para qué los usamos</h2>
                <p>
                    Para gestionar tu pedido: identificarlo, confirmar disponibilidad y coordinar el pago y la
                    entrega con vos por WhatsApp. Tu número de teléfono se usa solo para eso: no te enviamos
                    publicidad ni promociones sin tu permiso. No usamos estos datos para otra finalidad, ni los vendemos o
                    cedemos a terceros.
                </p>

                <h2>4. Qué pasa si no los das</h2>
                <p>
                    El nombre es obligatorio para poder registrar el pedido. Las observaciones son opcionales: si
                    no las completás, tu pedido se registra igual.
                </p>

                <h2>5. Dónde se guardan</h2>
                <p>
                    Los pedidos se guardan en la base de datos de Google Firebase y el sitio funciona sobre
                    Vercel; ambos servicios pueden tener sus servidores fuera de Argentina. Solo la persona
                    administradora de la tienda puede ver los pedidos. Cuando enviás el pedido por WhatsApp, el
                    mensaje pasa por esa aplicación y se rige además por sus propias políticas.
                </p>

                <h2>6. Cuánto tiempo los conservamos</h2>
                <p>
                    Mientras sean necesarios para gestionar el pedido y cumplir las obligaciones legales que
                    correspondan. Después, se eliminan.
                </p>

                <h2>7. Tus derechos</h2>
                <p>
                    Podés pedir acceso a tus datos, que los corrijamos, los actualicemos o los eliminemos.
                    Escribinos a <a href={`mailto:${RESPONSABLE.email}`}>{RESPONSABLE.email}</a> indicando tu
                    nombre y, si lo tenés, el código de tu pedido, y te respondemos en los plazos que fija la
                    ley. El derecho de acceso se ejerce en forma gratuita a intervalos no inferiores a seis
                    meses, salvo que acredites un interés legítimo (art. 14 de la Ley N° 25.326).
                </p>

                <p className="privacidad-legal">
                    LA AGENCIA DE ACCESO A LA INFORMACIÓN PÚBLICA, en su carácter de Órgano de Control de la Ley
                    N° 25.326, tiene la atribución de atender las denuncias y reclamos que interpongan quienes
                    resulten afectados en sus derechos por incumplimiento de las normas vigentes en materia de
                    protección de datos personales.{" "}
                    <a href="https://www.argentina.gob.ar/datos-personales" target="_blank" rel="noopener noreferrer">
                        Más información
                    </a>
                </p>

                <p className="mt-4 mb-0">
                    <Link to="/">← Volver al inicio</Link>
                </p>
            </article>
        </div>
    );
}
