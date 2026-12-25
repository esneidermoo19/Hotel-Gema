# ◆ User guide

**English** | [Español](user-guide.es.md)

For front desk and administration staff. The app's interface is in Spanish: names are given as they appear on screen, with their meaning in English.

## Who can do what

| Action | Front desk (Recepción) | Administration (Administración) |
|---|:---:|:---:|
| Book, check guests in and out | ✓ | ✓ |
| Take payments, record refunds and close the shift | ✓ | ✓ |
| Change the state of rooms | ✓ | ✓ |
| Edit guests and tasks | ✓ | ✓ |
| See the reports | ✓ | ✓ |
| Apply discounts | | ✓ |
| Void payments and extras | | ✓ |
| Manage users, rooms, rates and products | | ✓ |
| See the activity log | | ✓ |

## Signing in

Enter your email and password. If you forgot the password, an administrator can set a new one in **Ajustes** (Settings), under **Usuarios** (Users). After 10 failed attempts you have to wait 15 minutes.

## Room colours

| Appearance | State |
|---|---|
| ◇ White with an outline | **Lista:** ready for guests |
| ◆ Dark green | **Ocupada:** occupied |
| ◈ Medium green | **Por limpiar:** to be cleaned |
| ▨ Striped | **Mantenimiento:** under maintenance |

In **Hoy** (Today), tap a ready room to book it, an occupied one to open the guest's account, and any other to go to **Habitaciones** (Rooms).

## Creating a reservation

1. Tap **Reserva** (Reservation), at the top right, or an empty day in the **Calendario** (Calendar).
2. Choose the dates and the number of people. Only free rooms with enough capacity are shown.
3. Choose the room.
4. Enter the guest's name. If they are already registered, tap them in the list that appears to use their record.
5. Mark the reservation as **Confirmada** (Confirmed) or **Por confirmar** (To be confirmed) and enter the deposit, if there was one.
6. Tap **Crear reserva** (Create reservation).

A reservation to be confirmed also holds the room. It must be confirmed before checking the guest in.

## Reservation states

| State | What it means |
|---|---|
| Pendiente (Pending) | Still to be confirmed |
| Confirmada (Confirmed) | The guest has not arrived yet |
| Alojado (Staying) | The guest has checked in |
| Finalizada (Finished) | The guest has checked out |
| Cancelada (Cancelled) | The room was released. This cannot be undone |

## Checking in

Open the reservation and tap **Registrar entrada** (Check in). The button appears from the day of arrival and only works if the room is clean and unoccupied.

If the guest arrives early, change the dates first with **Cambiar fechas o habitación** (Change dates or room).

## During the stay

- **Extras:** in **Consumos** (Extras), tap the products and choose the room under **Se cobra a** (Charge to). They are added to the guest's account. To take payment on the spot, choose **Venta directa, paga ahora** (Direct sale, pays now).
- **Payments:** in the reservation, tap **Registrar pago** (Record payment). You can take just part of the balance.
- **More or fewer nights:** tap **Cambiar salida** (Change departure). The total is recalculated.

## Checking out

1. If the guest leaves earlier than planned, use **Cambiar salida** (Change departure) first. Otherwise the full stay is charged.
2. Tap **Registrar salida** (Check out).
3. Choose how the balance is paid and confirm.

The room changes to **Por limpiar** (To be cleaned). When it is ready, tap **Marcar limpia** (Mark as clean) in **Habitaciones** (Rooms).

## Cancelling and refunding

A pending or confirmed reservation can be cancelled with **Cancelar reserva** (Cancel reservation). If the guest had already paid, open the cancelled reservation and tap **Registrar devolución** (Record refund).

## Closing the shift

1. In **Caja** (Cash), tap **Cerrar turno** (Close shift).
2. Count the cash and enter the amount. The app shows whether it matches, is over or is short.
3. Enter how much cash you leave for the next shift. It cannot be more than you counted.

Payments from a closed shift can no longer be voided. For the first shift, the app assumes the till starts at zero.

## Administration only

- **Discount:** it is inside the reservation and applies to the stay, not to extras.
- **Voiding a payment:** in **Caja** (Cash), tap **Anular** (Void) and enter the reason. If it belonged to a reservation, the amount becomes due again. If it was a direct sale, the sale is voided too.
- **Voiding an extra:** in the reservation, while the guest is still staying.
- **Rates:** a change only affects new reservations.
- **Deactivating a room:** untick **Se puede reservar** (Can be booked). This is not allowed if it has active reservations.
- **Products:** their prices are entered without tax.
- **Activity:** shows the last 200 sensitive actions, with who did them and when.

## Reports

| Figure | How it is calculated |
|---|---|
| Occupancy (Ocupación) | Nights booked divided by nights available |
| Revenue (Ingresos) | Accommodation plus extras, without tax |
| Average daily rate (Tarifa media, ADR) | Accommodation divided by nights booked |
| RevPAR | Accommodation divided by nights available |

Pending and cancelled reservations are not counted. Available nights are calculated with the rooms that are active now.

## Useful details

- The screen refreshes by itself every minute, so several people can work at the same time.
- Searching in **Reservas** (Reservations) looks through all of them, including finished and cancelled ones.
- **Descargar lista** (Download list) saves the reservations on screen to a file that Excel can open.
- The app shows the last 400 days of operation. Anything older is still stored in the database.
