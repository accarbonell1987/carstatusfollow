import { CircleHelpIcon } from 'lucide-react';

import type { HelpTopic } from '../help.types';

import { routes } from '@/shared';

/** The questions a shop asks most, answered with the messages the screens actually show. */
export const faqTopic: HelpTopic = {
  slug: 'faq',
  title: 'Preguntas frecuentes',
  summary: 'Mails que no llegan, contraseñas olvidadas, links vencidos y otros problemas comunes.',
  icon: CircleHelpIcon,
  sections: [
    {
      id: 'email-not-received',
      title: 'El cliente no recibe los mails',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Abrí la ficha del cliente en **Clientes** y revisá que el **Email** esté bien escrito.',
            'Para los avisos de la orden, fijate que **Acepta avisos de servicio** esté prendido.',
            'Fijate que la orden tenga prendido **Avisos al cliente** (en la tarjeta **Bitácora**) y que el estado esté marcado en **Taller** → **Avisos al cliente**. Al entregar o cancelar nunca se manda mail.',
            'Si lo necesita ya, tocá **Avisar ahora** en la orden.',
            'Pedile que mire en spam o correo no deseado.',
            'Si pidió el link por el QR: tiene que escribir el mismo email que tiene el taller, y se puede pedir una vez por minuto.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Mientras tanto, usá **WhatsApp** en la orden o **Link del portal** para mandarle el acceso. Si ningún cliente recibe mails, puede que el envío de mails no esté configurado en el servidor: avisale a quien instaló el sistema.',
        },
      ],
    },
    {
      id: 'assistant-not-working',
      title: 'El asistente de recepción no arma la orden',
      blocks: [
        {
          kind: 'terms',
          items: [
            {
              term: 'El asistente no está disponible por ahora',
              description:
                'Es un problema nuestro, no del taller: ya lo estamos revisando. Mientras tanto, completá la recepción a mano.',
            },
            {
              term: 'El asistente no respondió',
              description: 'Fue un problema momentáneo. Probá de nuevo en un rato.',
            },
            {
              term: 'El dictado necesita internet o no pudo usar el micrófono',
              description:
                'Revisá que el navegador tenga permiso para usar el micrófono. Si no pudo pasarlo a texto, dictá de nuevo más cerca del micrófono o escribilo.',
            },
            {
              term: 'No aparece "Completar con IA" en el diagnóstico, o no pudo completarlo',
              description:
                'El botón aparece cuando podés editar la orden y el asistente está disponible. Si falla, probá de nuevo o completá el diagnóstico a mano.',
            },
            {
              term: 'El asistente no pudo armar la recepción',
              description:
                'Contalo con otras palabras o sumá una foto del tablero o la patente. Mientras tanto, completá las cajas de **Nueva recepción** a mano.',
            },
          ],
        },
      ],
    },
    {
      id: 'missing-sections',
      title: 'No veo Turnos, Mantenimiento o Reparaciones',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Esas secciones dependen del plan de CarStatus que tiene tu organización en Corehub:',
        },
        {
          kind: 'terms',
          items: [
            {
              term: 'Básico',
              description:
                'Clientes, vehículos con fotos, órdenes, tablero, historial en PDF y el resumen del inicio. Hasta 3 personas, 100 órdenes y 150 créditos de IA por mes.',
            },
            {
              term: 'Taller',
              description:
                'Todo lo del Básico, más el portal del cliente con la etiqueta QR y los mails de estado, los turnos y el mantenimiento con avisos por WhatsApp con un toque. Hasta 8 personas, 300 órdenes y 400 créditos de IA por mes.',
            },
            {
              term: 'Pro',
              description:
                'Todo lo del Taller, más las reparaciones por etapas y sus plantillas. Hasta 20 personas, 800 órdenes y 1.000 créditos de IA por mes.',
            },
            {
              term: 'Enterprise',
              description:
                'Todo lo del Pro, sin tope de personas ni de órdenes, con 2.000 créditos de IA incluidos y el resto facturado a fin de mes. Se contrata aparte, para empresas con mucho volumen.',
            },
          ],
        },
        {
          kind: 'paragraph',
          text: 'Si entrás a una sección que tu plan no incluye, CarStatus te dice con qué plan viene. Lo que ya cargaste no se borra: vuelve a aparecer al cambiar de plan. El tope de personas cuenta a quienes ya entraron a CarStatus: si se llena, alguien nuevo no puede entrar, pero nadie que ya trabaja pierde el lugar. Las órdenes se cuentan por mes, canceladas incluidas: al llegar al 80 % aparece un aviso arriba de cada pantalla y, al llegar al tope, no se pueden abrir órdenes nuevas hasta el día 1 (las abiertas siguen igual). Los créditos de IA también se cuentan por mes: una recepción con IA gasta 3, un diagnóstico o una respuesta del chat 1, y los resúmenes y las preguntas al historial no gastan. Avisan desde el 80 % y, sin créditos, el asistente no completa nada hasta el día 1 (todo se sigue a mano), salvo que sumes un pack de créditos. En la prueba gratis hay 100 créditos. El plan lo cambia el administrador de tu organización desde Corehub.',
        },
      ],
    },
    {
      id: 'forgot-password',
      title: 'Me olvidé la contraseña',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tu contraseña es la de Corehub: recuperala desde la pantalla de entrada de Corehub con **Olvidé mi contraseña**. Si no te llega el mail, pedile ayuda al administrador de tu organización.',
        },
      ],
    },
    {
      id: 'link-expired',
      title: 'El cliente dice que el link no anda',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Si ve "El link venció o ya no sirve", pasaron los 7 días. Mandale uno nuevo desde **Clientes** (ícono del link) o que lo pida escaneando el QR del vehículo.',
        },
      ],
    },
    {
      id: 'role-not-allowed',
      title: 'Me aparece "Tu rol no permite hacer esto"',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Tu rol no habilita esa acción. Mirá qué puede cada rol en Primeros pasos y, si corresponde, pedile al administrador de tu organización que te lo cambie en Corehub.',
        },
      ],
      links: [{ href: `${routes.helpTopic('getting-started')}#roles`, label: 'Ver los roles' }],
    },
    {
      id: 'order-locked',
      title: 'No puedo cambiar un precio de una orden terminada',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Con la orden **Terminada** los ítems y los impuestos quedan bloqueados. Tocá **Reabrir**, corregí y volvé a **Marcar terminada**. Ojo: al reabrir, el cliente recibe de nuevo el mail de "estamos trabajando". Una orden **Entregada** ya no se puede cambiar.',
        },
      ],
    },
    {
      id: 'cannot-delete',
      title: 'No me deja borrar un cliente o un vehículo',
      blocks: [
        {
          kind: 'list',
          items: [
            'Solo el dueño borra clientes y vehículos.',
            'Si el cliente todavía tiene vehículos, borralos o pasáselos a otro cliente primero (editando el vehículo).',
            'Si tiene órdenes de servicio, no se puede borrar: el historial se guarda.',
          ],
        },
      ],
    },
    {
      id: 'plate-taken',
      title: 'Dice "Ya hay otro vehículo con esa patente"',
      blocks: [
        {
          kind: 'paragraph',
          text: 'El vehículo ya está cargado, quizás a nombre de otro cliente. Buscalo con **Ctrl+K** por la patente; si cambió de dueño, editalo y cambiá el **Dueño** en vez de cargarlo de nuevo.',
        },
      ],
    },
    {
      id: 'missing-reminder',
      title: 'Un vehículo no aparece en Mantenimiento',
      blocks: [
        {
          kind: 'list',
          items: [
            'La mano de obra tiene que estar elegida **Del catálogo**, no escrita a mano.',
            'Ese service tiene que tener un plan **Activo** en **Planes**.',
            'La orden tiene que estar **Terminada**.',
            'Si el plan es por km, cargá el **Kilometraje al ingresar** en la orden.',
            'Mirá en **Próximos** o **Pospuestos**: puede que todavía falte o que alguien lo haya pospuesto.',
          ],
        },
      ],
      links: [{ href: routes.helpTopic('maintenance'), label: 'Cómo funciona Mantenimiento' }],
    },
    {
      id: 'photos-unavailable',
      title: 'Las fotos no se suben',
      blocks: [
        {
          kind: 'list',
          items: [
            'Si dice "Las fotos no están configuradas en el servidor", falta configurar el almacenamiento de fotos: avisale a quien instaló el sistema.',
            'Si dice que la orden ya tiene 30 fotos, borrá alguna para sumar otra.',
            'Usá fotos JPG, PNG o WebP; las de la cámara del celular andan bien.',
          ],
        },
      ],
    },
    {
      id: 'feedback',
      title: 'Quiero reportar un problema o proponer una idea',
      blocks: [
        {
          kind: 'steps',
          items: [
            'Tocá **Comentarios** arriba a la derecha, al lado de **Ayuda** (en el celular, **Enviar comentario** al final del menú **☰**).',
            'Elegí **Algo no anda**, **Tengo una idea** o **Me gusta** y contá qué pasó o qué te gustaría. Si ayuda, tocá **Adjuntar captura** y sumá una foto de la pantalla.',
            'Tocá **Enviar**. Le llega al equipo que hace CarStatus con tu nombre, tu email, la pantalla donde estabas y la versión, así que no hace falta que los escribas.',
          ],
        },
        {
          kind: 'tip',
          text: 'Lo puede mandar cualquiera del taller. Tus clientes tienen el mismo botón en el portal (**¿Algo para mejorar? Contanos**), y esos comentarios también nos llegan a nosotros, no al taller.',
        },
      ],
    },
    {
      id: 'legal-and-privacy',
      title: 'Términos, privacidad y la versión del sistema',
      blocks: [
        {
          kind: 'paragraph',
          text: 'Al pie de cada pantalla, en el sistema, en el portal y en la entrada, están los links a **Términos**, **Privacidad** y **Cookies**. Se abren sin sesión, así que podés pasárselos a un cliente. Por ahora son una versión preliminar, pendiente de revisión legal.',
        },
        {
          kind: 'list',
          items: [
            'El taller es el responsable de los datos de sus clientes: si un cliente pide ver, corregir o borrar sus datos, el pedido te llega a vos.',
            'Antes de pedir el link del portal por el QR, el cliente ve que al continuar acepta la Política de privacidad.',
            'No hay aviso de cookies porque el sistema no usa cookies de seguimiento ni de publicidad. Sí mide cómo se usa (qué pantallas y botones), sin nombres ni datos de tus clientes.',
            'El pie también muestra la **Versión** (por ejemplo, 2026.10.15.2+9bb7a9f). Si reportás un problema con **Comentarios**, la versión se manda sola.',
          ],
        },
      ],
      links: [
        { href: routes.legalPrivacy, label: 'Política de privacidad' },
        { href: routes.legalTerms, label: 'Términos' },
        { href: routes.legalCookies, label: 'Cookies' },
      ],
    },
  ],
};
