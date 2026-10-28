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
            'Cargá el **Teléfono** como lo diga el cliente (por ejemplo 0981 123 456): con un celular, los botones de WhatsApp abren su chat directo; sin celular, WhatsApp te pide elegir el contacto.',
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
      id: 'customer-list',
      title: 'La lista de clientes',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Cada fila muestra al cliente (las empresas con un edificio en lugar de iniciales), su teléfono y email, cuántos vehículos tiene y cómo se le avisa: **Recibe avisos** (tiene email y aceptó los avisos), **No quiere avisos**, **Solo WhatsApp** (tiene teléfono pero no email) o **No se le puede avisar** (ni teléfono ni email). **En el taller** aparece si tiene una orden en curso.',
        },
        {
          kind: 'list',
          items: [
            'Arriba elegís **Todos**, **Personas** o **Empresas** y prendés los filtros rápidos: **Con vehículo en el taller**, **Sin mail para avisos** y **Sin portal** (si el plan incluye el portal). Se pueden combinar.',
            'En cada fila, el globo abre **WhatsApp** con un saludo, la cadena da el **Link del portal** y el menú **…** tiene **Ver sus órdenes**, **Nuevo vehículo**, **Editar** y **Borrar**.',
            'Tocá un cliente y su ficha se abre en el panel de la derecha (en el celular, a pantalla completa): teléfono con **WhatsApp**, email y dirección, desde cuándo es cliente, cuántas visitas tiene, sus vehículos con **+** para abrir una **Nueva recepción** con cada uno y **Nuevo vehículo** para cargarle otro, sus últimas órdenes y las **Notas del taller**, que se escriben o se dictan con el micrófono y se guardan con **Guardar nota**. Abajo: **Link del portal**, **Todas las órdenes**, **Editar** y el menú **…**. La **✕** la cierra.',
            'Sin ningún cliente elegido, el panel cuenta cuántos clientes hay, cuántos reciben avisos y cuántos usan el portal, y lista a los que **no se les puede avisar**: tocá uno para abrir su ficha y completar los datos.',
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
          text: 'Primero tiene que existir el cliente: todo vehículo tiene un dueño. Si ya está cargado, lo más rápido es abrir su ficha en **Clientes** y tocar **Nuevo vehículo** (o el menú **…** de su fila): el formulario se abre con el **Dueño** ya puesto y te salteás el primer paso.',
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
          text: 'Para ver o sumar fotos después, tocá el vehículo en la lista y, en su ficha, tocá la foto grande o el ícono de **Ficha completa**. Se puede borrar cualquier foto menos la última: todo vehículo queda siempre con al menos una. Para cambiar la portada, abrí una foto y tocá **Usar como portada** (dueño y asesor). Si borrás la portada, pasa a serlo la foto más vieja. El cliente las ve en el portal.',
        },
        {
          kind: 'tip',
          text: 'Si el vehículo cambia de dueño, abrí su ficha, tocá el lápiz (**Editar**) y cambiá el **Dueño**. Las órdenes nuevas quedan a nombre del dueño actual.',
        },
      ],
      links: [{ href: routes.vehicles, label: 'Ir a Vehículos' }],
    },
    {
      id: 'vehicle-list',
      title: 'La lista de vehículos',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Cada fila muestra la foto, el vehículo con su patente y kilometraje, el dueño y dónde está: **En el taller** con el estado de su orden, la **Última visita** (en ámbar si pasaron más de 6 meses) o **Sin visitas**.',
        },
        {
          kind: 'list',
          items: [
            'Arriba elegís el **Tipo** y prendés los filtros rápidos: **En el taller**, **Service por vencer** (si el plan incluye mantenimiento) y **Sin visitas hace 6 meses**. Se pueden combinar.',
            '**Lista** o **Fotos** cambia la vista: en **Fotos** cada vehículo es su portada, para encontrarlo por cómo se ve.',
            'En cada fila, **+** abre **Nueva recepción** con ese vehículo ya elegido, el reloj abre su **Historial** y el menú **…** tiene **Descargar historial (PDF)**, **Etiqueta QR** y **Borrar**.',
            'Tocá un vehículo y su ficha se abre en el panel de la derecha (en el celular, a pantalla completa): fotos, dueño con **WhatsApp** y **Sus órdenes**, la orden en curso, kilometraje, última visita, color, VIN, el próximo service y las últimas visitas. Abajo, **Nueva recepción** y debajo **Historial**, **Ficha completa**, **Editar** y el menú **…**. La **✕** la cierra.',
            'Sin ningún vehículo elegido, el panel muestra cuántos hay, cuántos están en el taller y cuántos tienen el service por vencer, y los primeros de la lista de llamados de **Mantenimiento**.',
          ],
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
      audience: 'Dueño y asesor',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En **Historial** (menú **Vehículos**) buscás un vehículo y ves todo lo que se le hizo en el taller.',
        },
        {
          kind: 'steps',
          items: [
            'Escribí la patente, el VIN, la marca, el modelo o el nombre del dueño.',
            'Si hace falta, achicá la lista con **Tipo**, **Año** (desde y hasta), **Kilometraje** (desde y hasta) y **Última visita** (último mes, últimos 3 meses o último año). **Limpiar filtros** los saca todos.',
            'Tocá el vehículo para abrir su historial.',
          ],
        },
        {
          kind: 'list',
          items: [
            'Arriba, el vehículo con su dueño, cuántas visitas tiene desde cuándo y cuántos km hizo con el taller, y los botones **Ficha**, **PDF**, **Etiqueta QR** (con el portal en el plan) y **Nueva recepción**.',
            '**Visitas**: un árbol con cada orden y cada reparación. Elegís **Todo**, **Órdenes** o **Reparaciones**, desde cuándo (**Todo el tiempo**, **Último año** o **Últimos 2 años**) y **Ordenar por** **Fecha** (por año), **Kilometraje** (de a 10.000 km) o **Tipo**. La flecha de cada visita la abre y muestra sus trabajos y repuestos, o las etapas de la reparación. Las órdenes de una etapa aparecen adentro de su reparación.',
            '**Regla de kilometraje**: cada punto es una visita según el km con que entró (los de reparaciones en otro color) y la línea punteada es el próximo service por km. Tocá un punto para elegir esa visita.',
            'Tocá una visita para ver su detalle a la derecha (en el celular, en pantalla completa): estado, fecha, km, trabajos o etapas con el total, la recepción y **Abrir orden** o **Abrir reparación**. La **✕** vuelve al resumen.',
            'Sin nada elegido, el panel resume lo que filtraste: **Visitas**, **Gasto total**, **Cada** cuántos km viene, y cuánto fue mano de obra y cuánto repuestos. Cuentan solo órdenes terminadas o entregadas.',
            'Debajo del resumen: **Próximos services** (si el plan incluye mantenimiento) y **Repuestos e insumos**, lo que se le puso en las órdenes terminadas, sumado (por ejemplo "Aceite 5W30: 16 en 4 órdenes"). Los repuestos del catálogo se juntan aunque se hayan escrito distinto.',
            '**Resumen del asistente**: tocá **Resumir** y el asistente escribe en pocas líneas lo que hay que saber del vehículo (cómo está, la última visita, lo que viene y lo que se repite) y marca lo que conviene mirar, como un repuesto que se cambia muy seguido. **Escuchar** lo lee en voz alta y **Detener** lo corta. Queda guardado: si después hay visitas nuevas, avisa y aparece **Actualizar**. Lo hace la IA que el dueño eligió para **Resúmenes del historial** (Claude, OpenAI o DeepSeek), con la clave del taller, y nunca habla de precios.',
            '**Preguntale al historial**: escribí o dictá (botón **Dictar**) una pregunta como "¿qué aceite usa?" o "¿cuándo se cambió la correa?" y tocá **Preguntar**. El asistente responde con lo que dicen las órdenes y abajo muestra en cuáles se basó (**Orden #**), para abrirlas. Las respuestas no se guardan: quedan en pantalla mientras estás ahí. Aparece cuando el vehículo tiene visitas y la IA elegida para los resúmenes tiene su clave cargada.',
            'Las órdenes canceladas no aparecen. Las que están en curso aparecen, pero no suman en el resumen ni en los repuestos.',
          ],
        },
        {
          kind: 'tip',
          text: '**PDF** baja el historial para mandárselo al cliente o imprimirlo, con los datos del taller, la recepción de cada orden y los repuestos usados. También lo bajás desde **Vehículos** con **Descargar historial (PDF)** en el menú **…** de cada fila. El botón **Ver historial** de la ficha del vehículo y la búsqueda con **Ctrl+K** abren esta misma pantalla.',
        },
      ],
      links: [{ href: routes.history, label: 'Ir a Historial' }],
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
            'En **Vehículos**, abrí el menú **…** del vehículo y tocá **Etiqueta QR**. Se descarga un PDF.',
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
          text: 'En **Clientes** y en **Vehículos**, **Borrar** está en el menú **…** de la fila y de la ficha. Siempre pide confirmación antes de borrar. El historial se cuida:',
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
