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
            'Acordate de que solo se manda mail al pasar a **En trabajo**, **Esperando repuestos** o **Terminada**; no al abrir, entregar ni cancelar.',
            'Pedile que mire en spam o correo no deseado.',
            'Si pidió el link por el QR: tiene que escribir el mismo email que tiene el taller, y se puede pedir una vez por minuto.',
          ],
        },
        {
          kind: 'paragraph',
          text: 'Mientras tanto, usá **Avisar por WhatsApp** en la orden o **Link del portal** para mandarle el acceso. Si ningún cliente recibe mails, puede que el envío de mails no esté configurado en el servidor: avisale a quien instaló el sistema.',
        },
      ],
    },
    {
      id: 'forgot-password',
      title: 'Me olvidé la contraseña',
      blocks: [
        {
          kind: 'paragraph',
          text: 'En la pantalla de entrada no hay "olvidé mi contraseña": te la resetea el dueño.',
        },
        {
          kind: 'steps',
          items: [
            'El dueño entra a **Equipo**, toca **…** en tu fila y elige **Nueva contraseña**.',
            'Escribe una contraseña nueva de al menos 8 caracteres y toca **Cambiar contraseña**.',
            'Entrás con esa contraseña y la cambiás por una tuya desde **Mi cuenta**.',
          ],
        },
        {
          kind: 'tip',
          text: 'Si tu cuenta también se usa en otro taller, el dueño no la puede cambiar (dice **Contraseña: la cambia la persona**). El dueño tampoco puede resetear la suya desde Equipo: la cambia en Mi cuenta.',
        },
      ],
      links: [{ href: routes.staff, label: 'Ir a Equipo' }],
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
          text: 'Tu rol no habilita esa acción. Mirá qué puede cada rol en Primeros pasos y, si corresponde, pedile al dueño que te lo cambie en **Equipo**.',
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
            'No hay aviso de cookies porque el sistema no usa cookies de seguimiento ni analítica.',
            'El pie también muestra la **Versión** (por ejemplo, 2026.10.15.2+9bb7a9f). Si reportás un problema, decí qué versión ves.',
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
