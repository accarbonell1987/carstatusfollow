import { routes, type HelpSection } from '@/shared';

/**
 * The portal's help, in the customer's words. Link and session lengths are the API defaults
 * (PORTAL_LINK_TTL_DAYS = 7, PORTAL_SESSION_TTL_DAYS = 90); appointment limits mirror the
 * appointment rules (tomorrow to 60 days ahead, 3 open at a time).
 */
export const portalHelpSections: HelpSection[] = [
  {
    id: 'sign-in',
    title: 'Cómo entrar',
    blocks: [
      {
        kind: 'paragraph',
        text: 'No necesitás usuario ni contraseña. Entrás con un link que te da el taller, de dos maneras:',
      },
      {
        kind: 'terms',
        items: [
          {
            term: 'Por WhatsApp o email',
            description:
              'El taller te manda un link por WhatsApp, o te llega en los emails que avisan cómo va tu vehículo. Abrilo y listo.',
          },
          {
            term: 'Con el QR de tu vehículo',
            description:
              'Escaneá con la cámara del celular la etiqueta QR que el taller pegó en tu vehículo. Escribí el email que le diste al taller y tocá **Mandame el link**. En unos minutos te llega un email para entrar; si no lo ves, mirá en spam.',
          },
        ],
      },
      {
        kind: 'tip',
        text: 'Por el QR solo te llega el link si escribís el mismo email que tiene el taller. Si el taller no tiene tu email, pedile el link por WhatsApp.',
      },
    ],
  },
  {
    id: 'how-long',
    title: 'Cuánto dura',
    blocks: [
      {
        kind: 'list',
        items: [
          'El link sirve 7 días. Podés abrirlo las veces que quieras en ese tiempo.',
          'Una vez que lo abriste, ese celular o esa compu te recuerda durante 90 días: no tenés que volver a pedirlo.',
          'Si cambiás de celular, o pasaron los 90 días, abrí un link nuevo: pedilo por el QR o al taller.',
          'Si entraste desde un dispositivo que no es tuyo, tocá **Salir** al terminar.',
        ],
      },
    ],
  },
  {
    id: 'what-you-see',
    title: 'Qué podés ver',
    blocks: [
      {
        kind: 'list',
        items: [
          'Tus vehículos en el taller. Los que están ahí ahora van primero, en grande, con su foto y cómo va la visita o la reparación; los demás, en una fila cada uno. En la página de cada vehículo tocá una foto para verla grande.',
          'Cómo va la visita: **Recibido**, **En reparación** (con aviso si está esperando repuestos) y **Listo para retirar**.',
          'El motivo de la visita, el diagnóstico, los trabajos y repuestos con sus precios y el total.',
          'Las fotos que sacó el taller, con el botón **Ver fotos**.',
          'El historial de visitas anteriores. En la página del vehículo, las reparaciones y las órdenes van en dos secciones, **Reparaciones** y **Órdenes**: tocá el título para abrirlas o cerrarlas. La que tiene algo en curso ya aparece abierta.',
          'Los próximos services: **Vencido**, **Se acerca** o **Al día**.',
          'Tus turnos, y los datos del taller: dirección, teléfono, email, sitio web y el mapa. Con **Ir ahora** se abre Google Maps con el camino hasta el taller (también podés tocar **Abrir en Waze**). Lo ves al pie del inicio y de cada vehículo.',
        ],
      },
    ],
  },
  {
    id: 'repairs',
    title: 'Reparaciones por etapas',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Cuando el trabajo es largo, como un motor que hay que desarmar y rectificar, el taller lo arma como una **reparación** con varias **etapas**. La ves arriba de todo en la página de tu vehículo, en **Tu reparación**.',
      },
      {
        kind: 'list',
        items: [
          'La barra de **Avance** cuenta las etapas hechas sobre las que hay que hacer.',
          'Cada etapa dice si está hecha (con la fecha), en curso, esperando repuestos o pendiente, y la fecha estimada si el taller la cargó.',
          '**Afuera del taller** marca las etapas que se hacen en otro lado, como la rectificadora: el vehículo no avanza en el taller mientras tanto.',
          'Si la reparación está **Pausada**, arriba se ve el motivo.',
          'Si el taller lo muestra, ves cuánto lleva gastado cada etapa, el total y el presupuesto estimado. Los montos con **~** son estimados.',
          'Cada etapa tiene su orden, con sus trabajos y repuestos, en **Órdenes**, dentro del **Historial**: ahí dice de qué etapa es.',
        ],
      },
      {
        kind: 'tip',
        text: 'Si le diste tu email al taller, te llega un aviso cuando una etapa empieza, cuando espera repuestos y cuando termina, y otro cuando tu vehículo está listo para retirar.',
      },
    ],
  },
  {
    id: 'appointments',
    title: 'Pedir un turno',
    blocks: [
      {
        kind: 'steps',
        items: [
          'Entrá a tu vehículo y tocá **Pedir turno**, o tocalo al lado de un service en **Próximos services**.',
          'Tocá el día en la fila de días (los domingos no aparecen); para uno más adelante, tocá **Otra fecha**, hasta dentro de 2 meses. Después elegí **Mañana** o **Tarde**.',
          'Si querés, contá qué necesitás (podés dictarlo con el micrófono) y tocá **Pedir turno**.',
          'El taller te confirma la hora exacta. Si le diste tu email, te llega la respuesta por mail; también la ves en **Tus turnos**.',
        ],
      },
      {
        kind: 'list',
        items: [
          'Podés tener hasta 3 turnos pedidos o confirmados a la vez.',
          'Cuando el taller lo confirma, tocá **Agregar al calendario** y abrí el archivo para guardarlo en tu teléfono. Si el taller cambia la hora, tocalo otra vez.',
          'Si no podés ir, tocá **Cancelar turno** antes de la fecha.',
          'Si el taller no puede ese día, el turno aparece como **No disponible** y podés pedir otro.',
        ],
      },
    ],
  },
  {
    id: 'privacy',
    title: 'Lo que no se muestra',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Solo ves tus vehículos. Las notas internas del taller nunca se muestran, y las visitas canceladas tampoco.',
      },
    ],
  },
  {
    id: 'your-data',
    title: 'Tus datos',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Al pedir el link aceptás la Política de privacidad: ahí dice qué datos guarda el taller, para qué y cómo pedir que los corrijan o borren. Los links a **Términos**, **Privacidad** y **Cookies** están al pie de cada pantalla.',
      },
    ],
    links: [{ href: routes.legalPrivacy, label: 'Política de privacidad' }],
  },
  {
    id: 'contact',
    title: '¿Algo no anda?',
    blocks: [
      {
        kind: 'paragraph',
        text: 'Si el link dice que venció, pedí uno nuevo por el QR o al taller. Para cualquier otra duda, escribile o llamá al taller: el teléfono está en la pantalla de tus vehículos.',
      },
      {
        kind: 'paragraph',
        text: 'Si querés contarnos algo del portal (algo que no anda, una idea o algo que te gustó), tocá **¿Algo para mejorar? Contanos**, abajo de todo en tus vehículos. Le llega al equipo que hace CarStatus, no al taller: para tu vehículo o tu turno, hablá con el taller.',
      },
    ],
    links: [{ href: routes.portal, label: 'Ver mis vehículos' }],
  },
];
