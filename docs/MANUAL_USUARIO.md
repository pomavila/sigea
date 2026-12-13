# Manual de usuario de SIGEA

**SIGEA – Sistema Integral de Gestión de Estacionamiento** · UNICENTRO CAJAMARCA S.A.C.
Versión del Sprint 4 (diciembre de 2026).

## 1. Ingreso al sistema

1. Abrir el enlace del sistema en el navegador (computadora o celular).
2. Escribir el **usuario** y la **contraseña** que entregó la gerencia y pulsar **Ingresar**.
3. La sesión dura **8 horas**. Para salir, pulsar **Salir** (arriba a la derecha).
4. Tras **5 intentos fallidos** seguidos, el ingreso se bloquea 15 minutos.

## 2. Qué puede hacer cada rol

| Pantalla | Caja | Área operativa | Gerencia |
|---|:-:|:-:|:-:|
| Panel de cobranza | ✔ | ✔ | ✔ |
| Abonados (consultar) | ✔ | ✔ | ✔ |
| Nuevo abonado, registrar pagos | ✔ | — | ✔ |
| Anular un pago | — | — | ✔ |
| Cuadre de caja del día | ✔ | — | ✔ |
| Control de salida | ✔ | ✔ | ✔ |
| Incidentes (registrar y consultar) | ✔ | ✔ | ✔ |
| Cerrar incidentes y ver el video | — | — | ✔ |
| Bitácora de monitoreo | ✔ | ✔ | ✔ |
| Reporte semanal de la bitácora | — | — | ✔ |
| Dashboard y reportes mensuales | — | — | ✔ |

## 3. Cobranza

### Registrar un abonado
**Cobranza → Nuevo abonado**. Completar los datos personales (DNI de 8 dígitos, celular de 9 que empieza en 9), el vehículo, el espacio libre, la tarifa y las fechas del contrato. Pulsar **Registrar**.

### Cobrar a un abonado
1. **Cobranza → Abonados** → buscar por nombre, DNI o placa → **Ver pagos**.
2. En **Registrar pago** elegir los meses (el monto se calcula solo) y el medio de pago.
3. Con **Yape** o **Plin** aparece el **QR del negocio**: el abonado paga y muestra su constancia.
4. Escribir el **n.° de operación** (obligatorio en pagos digitales; no se puede repetir).
5. **Registrar pago** → **Sí, registrar**.
6. Usar **Comprobante** (PDF) o **WhatsApp** para entregar el comprobante al abonado.

### Cuadre de caja
**Cobranza → Cuadre de caja**: total cobrado en el día por efectivo, Yape, Plin y transferencia. Los pagos anulados aparecen aparte y no suman. Botón **Imprimir** al cierre del turno.

## 4. Operación

### Control de salida
**Operación → Control de salida**. Escribir la placa del vehículo que sale y pulsar **Enter**:
- **Alerta roja**: el abonado tiene deuda. Cobrar antes de que se retire (botón **Registrar pago**).
- **Verde**: salida permitida.
- **Gris**: cliente por hora (se cobra con el parquímetro).

### Incidentes
**Operación → Incidentes**. Registrar fecha y hora, placa (si hay un vehículo involucrado), tipo y descripción.
Gerencia abre el incidente con **Ver** para:
- agregar el **enlace del video** de la cámara (ver `docs/GUIA_EVIDENCIA_VIDEO.md`);
- **cerrar** el incidente escribiendo cómo se resolvió.

### Bitácora de monitoreo
**Operación → Bitácora de monitoreo**. Al terminar de vigilar las cámaras, registrar el turno, las horas, las cámaras revisadas y si hubo novedad (si la hubo, describirla). Gerencia ve abajo el **reporte semanal**: turnos cubiertos, turnos sin monitoreo y horas por responsable.

## 5. Gerencia

### Dashboard
**Gerencia → Dashboard**: ingresos del mes, abonados morosos con la fecha de su último pago, ocupación de espacios, movimiento en la salida por hora e incidentes. Se puede elegir otro mes.

### Reportes mensuales
**Gerencia → Reportes**: elegir el mes y descargar el **reporte de cobranza** o el **reporte de incidentes** en **PDF** o **Excel**.

## 6. Preguntas frecuentes

- **"Ese número de operación ya fue registrado en otro pago vigente"**: esa constancia ya se usó; revisar la constancia del abonado. Si el pago anterior se registró mal, gerencia lo anula y el número queda libre para registrarlo bien.
- **¿Cómo se comprueba que el Yape o Plin llegó?** SIGEA no se conecta con los bancos. Al cerrar la caja, abrir el **Cuadre de caja**: cada pago digital aparece con su n.° de operación y monto; compararlos con los movimientos del día en la app de Yape o Plin del negocio. Si alguno no aparece en la app, gerencia anula el pago.
- **¿Se puede pagar medio mes?** No: cada pago cubre meses completos (de 1 a 12) y el monto debe ser exactamente meses × tarifa, para que el periodo pagado y la deuda se calculen sin errores.
- **"Sesión vencida"**: pasaron 8 horas; volver a ingresar.
- **El sistema tarda en abrir la primera vez del día**: el servidor gratuito se "despierta" en unos 50 segundos.
