import { UsersIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/** Loading customers and their vehicles, finding them again, the history PDF and the QR sticker. */
export const customersAndVehiclesTopic: HelpTopic = {
  slug: 'customers-and-vehicles',
  title: 'Clientes y vehículos',
  summary: 'Dar de alta, buscar, ver el historial e imprimir la etiqueta QR del vehículo.',
  icon: UsersIcon,
  sections: [
    {
      id: 'new-customer',
      title: 'Cargar un cliente',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Entrá a **Clientes** y tocá **Nuevo cliente**.',
            'Solo el **Nombre** es obligatorio. En **Tipo** elegí **Persona** o **Empresa**.',
            'Cargá el **Teléfono** como lo diga el cliente (por ejemplo 11 5555-0123): con eso andan los botones de WhatsApp.',
            'Cargá el **Email**: sin email no le llegan los avisos de la orden ni el link del portal por QR.',
            'Si hace falta, completá **DNI / CUIT**, **Dirección** y **Notas**.',
            'Revisá los dos interruptores: **Acepta avisos de servicio** (viene prendido: le llegan mails cuando cambia el estado de su orden) y **Acepta promociones**.',
            'Tocá **Guardar**.',
          ],
        },
      ],
      links: [{ href: routes.customers, label: 'Ir a Clientes' }],
    },
    {
      id: 'new-vehicle',
      title: 'Cargar un vehículo',
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Primero tiene que existir el cliente: todo vehículo tiene un dueño.',
        },
        {
          kind: 'steps',
          items: [
            'Entrá a **Vehículos** y tocá **Nuevo vehículo**.',
            'En **Dueño** buscá y elegí al cliente.',
            'Elegí el **Tipo** (Auto, Moto, Camión, Utilitario, Colectivo, Maquinaria u Otro) y escribí **Marca** y **Modelo**, que son obligatorios. Mientras escribís aparecen sugerencias: tocá una para completarla.',
            'Cargá la **Patente**: se guarda sin espacios ni guiones. También **Año** y **VIN / número de chasis** si los tenés.',
            'En **Color** tocá uno de los colores comunes, o el gotero para elegir cualquier otro: se guarda el nombre del color más parecido (Gris plata, Bordó). Si no es ninguno, escribilo a mano.',
            'En **Uso actual** poné el kilometraje de hoy y en **Se mide en** elegí **Kilómetros**, **Millas** u **Horas de motor** (para maquinaria).',
            'En **Fotos** tocá **Agregar fotos** y sacá o elegí al menos una: frente, costados, tablero, lo que sirva para dejar registrado cómo llegó. Sin foto no se puede guardar.',
            'La primera foto queda como **Portada**, con borde y estrella: es la que se ve en las listas, en las órdenes, en las reparaciones y en el portal del cliente. Para usar otra, tocá la estrella de esa foto.',
            'Tocá **Guardar**.',
          ],
        },
        {
          kind: 'tip',
          text: 'Cada vez que se carga un vehículo nuevo, a los dueños del taller les llega un mail con el vehículo, el cliente, quién lo cargó y cuántas fotos tiene. El dueño que lo cargó no recibe ese mail.',
        },
        {
          kind: 'tip',
          text: 'Las sugerencias de **Marca** salen de una lista de marcas que se venden en Paraguay (autos, motos y camiones) y de las que el taller ya cargó; las de **Modelo** siguen a la marca y al **Tipo** elegidos. Elegir una sugerencia evita que la misma marca quede escrita de varias formas (Toyota, TOYOTA, Toyta). Si la marca o el modelo no aparece, escribilo igual: se guarda tal cual y la próxima vez ya se sugiere.',
        },
        {
          kind: 'tip',
          text: 'Para ver o sumar fotos después, tocá la fila del vehículo (o la flecha **>** del final) para abrir su ficha. Se puede borrar cualquier foto menos la última: todo vehículo queda siempre con al menos una. Para cambiar la portada, abrí una foto y tocá **Usar como portada** (dueño y asesor). Si borrás la portada, pasa a serlo la foto más vieja. El cliente las ve en el portal.',
        },
        {
          kind: 'tip',
          text: 'Si el vehículo cambia de dueño, editalo (lápiz) y cambiá el **Dueño**. Las órdenes nuevas quedan a nombre del dueño actual.',
        },
      ],
      links: [{ href: routes.vehicles, label: 'Ir a Vehículos' }],
    },
    {
      id: 'search',
      title: 'Encontrar un cliente o un vehículo',
      blocks: [
        {
          kind: 'list',
          items: [
            'En **Clientes**, el buscador encuentra por nombre, teléfono, email o documento.',
            'En **Vehículos**, por patente, VIN, marca, modelo o dueño.',
            'Desde cualquier pantalla, **Ctrl+K** (o **Cmd+K** en una Mac) busca todo junto: patentes, clientes, vehículos y números de orden.',
          ],
        },
      ],
    },
    {
      id: 'history',
      title: 'Historial de un vehículo',
      blocks: [
        {
          kind: 'list',
          items: [
            'En **Vehículos**, el ícono de documento de cada fila (en el celular, **Descargar historial** en el menú **…** de la tarjeta) descarga el **historial en PDF**, con los datos del taller, para mandárselo al cliente o imprimirlo.',
            'Si buscás el vehículo con **Ctrl+K** y lo elegís, ves todas sus órdenes en pantalla, con un botón para bajar el mismo PDF.',
          ],
        },
      ],
    },
    {
      id: 'qr-sticker',
      title: 'Etiqueta QR del vehículo',
      blocks: [
        {
          kind: 'paragraph',
          text: 'La etiqueta lleva el nombre del taller, un código QR, el vehículo con su patente y la leyenda "Escaneá para ver el historial y los próximos services de tu vehículo".',
        },
        {
          kind: 'steps',
          items: [
            'En **Vehículos**, tocá el ícono del QR en la fila del vehículo (en el celular, **Etiqueta QR** en el menú **…**). Se descarga un PDF.',
            'Imprimilo y pegalo en el vehículo, en un lugar donde el cliente lo vea (por ejemplo el marco de la puerta o el parabrisas).',
            'Cuando el cliente lo escanea con el celular, escribe su email y le llega el link para entrar al portal.',
          ],
        },
        {
          kind: 'warning',
          text: 'El QR solo sirve si el cliente tiene cargado el **Email** en su ficha, y tiene que escribir exactamente ese. Si no tiene email, mandale el link por WhatsApp.',
        },
      ],
      links: [{ href: routes.helpTopic('customer-portal'), label: 'Cómo funciona el portal' }],
    },
    {
      id: 'delete',
      title: 'Borrar un cliente o un vehículo',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El ícono del tacho (en el celular, **Borrar** en el menú **…**) pide confirmación antes de borrar. El historial se cuida:',
        },
        {
          kind: 'list',
          items: [
            'Un cliente con vehículos no se puede borrar: borrá los vehículos o pasáselos a otro cliente primero.',
            'Un cliente o un vehículo con órdenes de servicio no se puede borrar.',
          ],
        },
      ],
    },
  ],
};
