import { StoreIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/** What the owner sets up once: the shop's profile, the team and the price catalog. */
export const shopSetupTopic: HelpTopic = {
  slug: 'shop-setup',
  title: 'Configurar el taller',
  summary:
    'Los datos que ve el cliente, sumar empleados y cargar servicios y repuestos (o el catálogo sugerido).',
  icon: StoreIcon,
  sections: [
    {
      id: 'shop-profile',
      title: 'Datos del taller',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Lo que cargues en **Taller** aparece en el portal de clientes, en los emails que reciben tus clientes y en el historial en PDF de cada vehículo. El resto del equipo lo ve, pero no lo puede cambiar.',
        },
        {
          kind: 'steps',
          items: [
            'Entrá a **Taller**.',
            'Completá **Nombre**, **Slogan** (una frase corta, por ejemplo "Todo en un solo lugar"), **Dirección**, **Teléfono**, **Email de contacto** y **Sitio web**. Los que dejes vacíos no se muestran.',
            'Para el mapa: abrí Google Maps en la compu, hacé clic derecho sobre el taller y tocá los números que aparecen arriba de todo (por ejemplo -34.6037, -58.3816). Se copian solos.',
            'Pegalos en **Ubicación en el mapa**. Si están bien, abajo aparece el mapa con el punto.',
            'Elegí la **Moneda** en la que cobrás y la **Zona horaria** del taller: la moneda cambia cómo se escriben los montos (no los convierte) y la zona horaria, la hora de los turnos en los emails.',
            'Tocá **Guardar**.',
          ],
        },
        {
          kind: 'tip',
          text: 'Si dejás vacía la ubicación, el portal no muestra el mapa ni el botón **Ir ahora**. El cliente igual ve la dirección y puede tocar el teléfono para llamar.',
        },
      ],
      links: [{ href: routes.shopSettings, label: 'Ir a Taller' }],
    },
    {
      id: 'shop-logo',
      title: 'Logo del taller',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El logo va arriba de cada email que reciben tus clientes (avisos de la orden, de las reparaciones, de los turnos y el link al portal), en el encabezado del portal y en el encabezado del sistema, al lado del nombre.',
        },
        {
          kind: 'steps',
          items: [
            'Entrá a **Taller**.',
            'En **Logo**, tocá **Subir logo** y elegí la imagen. Se guarda al toque, sin tocar **Guardar**.',
            'Para cambiarlo, tocá **Cambiar logo**. Para sacarlo, **Quitar** y confirmá.',
          ],
        },
        {
          kind: 'tip',
          text: 'Queda mejor un PNG con fondo transparente. Si no hay logo, los emails y los encabezados muestran el nombre del taller.',
        },
      ],
      links: [{ href: routes.shopSettings, label: 'Ir a Taller' }],
    },
    {
      id: 'staff',
      title: 'Sumar empleados',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Entrá a **Equipo** y tocá **Sumar persona**.',
            'Escribí el **Nombre** y el **Email** con el que va a entrar.',
            'Elegí el **Rol**: arranca en Mecánico, que es el que menos puede hacer.',
            'Inventale una **Contraseña inicial** de al menos 8 caracteres y tocá **Sumar**.',
            'Pasale el email y la contraseña. Conviene que la cambie apenas entre, desde **Mi cuenta**.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si esa persona ya tiene cuenta en otro taller, se suma con el nombre y la contraseña que ya usa: la contraseña que escribiste no se aplica.',
        },
        {
          kind: 'paragraph',
          text: 'En cada persona, el botón **…** tiene tres opciones:',
        },
        {
          kind: 'terms',
          items: [
            { term: 'Cambiar rol', description: 'Pasarla a Dueño, Recepción o Mecánico.' },
            {
              term: 'Nueva contraseña',
              description:
                'Para cuando se la olvidó. La anterior deja de servir y se cierran sus sesiones en todos los dispositivos. Si la cuenta también se usa en otro taller dice **Contraseña: la cambia la persona** y no se puede tocar desde acá.',
            },
            {
              term: 'Quitar del equipo',
              description:
                'Deja de poder entrar a este taller y se cierran sus sesiones acá. Sus órdenes y registros quedan.',
            },
          ],
        },
        {
          kind: 'warning',
          text: 'No podés cambiar tu propio rol ni quitarte del equipo, y el taller siempre tiene que tener al menos un dueño. Tu contraseña la cambiás vos desde **Mi cuenta**.',
        },
      ],
      links: [{ href: routes.staff, label: 'Ir a Equipo' }],
    },
    {
      id: 'catalog',
      title: 'Servicios y repuestos (el catálogo)',
      audience: 'Los precios los carga el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El catálogo es la lista de trabajos y repuestos que el taller usa seguido, con un precio de referencia. No lleva stock.',
        },
        {
          kind: 'steps',
          items: [
            'En **Servicios** tocá **Nuevo servicio**: nombre, precio de **Mano de obra** (los puntos de miles se ponen solos mientras escribís: 15000 queda 15.000) y una descripción si querés. Tocá **Guardar**.',
            'En **Repuestos** tocá **Nuevo repuesto**: **Nombre**, **Código**, **Marca** y **Precio**. Tocá **Guardar**.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Donde el precio está en 0 la lista muestra **Sin precio**: editalo con el lápiz y cargá el tuyo.',
        },
        {
          kind: 'tip',
          text: 'Cada orden guarda su propio precio: si mañana cambiás el catálogo, las órdenes viejas no cambian. Cargar los services en el catálogo es lo que después permite los recordatorios de mantenimiento.',
        },
      ],
      links: [
        { href: routes.serviceTypes, label: 'Ir a Servicios' },
        { href: routes.parts, label: 'Ir a Repuestos' },
      ],
    },
    {
      id: 'starter-catalog',
      title: 'Cargar el catálogo sugerido',
      audience: 'Solo el dueño',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Para no arrancar de cero, podés cargar de una vez unos 30 servicios, 40 repuestos, los planes de mantenimiento más comunes para autos, camionetas, motos y camiones, y plantillas de reparación para los trabajos largos (cigüeñal fundido, junta de tapa, embrague y otros).',
        },
        {
          kind: 'steps',
          items: [
            'En **Servicios**, **Repuestos**, **Mantenimiento > Planes** o **Reparaciones > Plantillas** tocá **Cargar catálogo sugerido**.',
            'Leé cuántos servicios, repuestos, planes y plantillas se van a agregar.',
            'Tocá **Cargar**. Si te arrepentiste, tocá **Cancelar** y no se agrega nada.',
          ],
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'No pisa lo tuyo',
              description:
                'Si ya tenés un servicio, repuesto o plantilla con el mismo nombre (aunque esté en mayúsculas), se deja el tuyo. Si ya tenés un plan para ese service y ese tipo de vehículo, también.',
            },
            {
              term: 'Sin precio',
              description:
                'Todo entra con precio 0, que la lista muestra como **Sin precio**. Poné los precios de tu taller.',
            },
            {
              term: 'Planes apagados',
              description:
                'Los planes entran pausados. En **Mantenimiento > Planes** prendé con **Activo** los que quieras usar.',
            },
          ],
        },
        {
          kind: 'tip',
          text: 'Lo que no uses lo podés borrar o renombrar. Si lo volvés a cargar, solo agrega lo que falte, incluso lo que hayas borrado.',
        },
      ],
      links: [
        { href: routes.serviceTypes, label: 'Ir a Servicios' },
        { href: routes.maintenancePlans, label: 'Ir a Planes' },
      ],
    },
  ],
};
