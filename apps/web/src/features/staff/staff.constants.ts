import type { MemberFormData } from './staff.types';

/** New members start as mechanics: the role with the least reach. */
export const EMPTY_MEMBER_FORM: MemberFormData = {
  name: '',
  email: '',
  role: 'mechanic',
  password: '',
};
