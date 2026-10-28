import type { HttpHelpers } from '@core/core/services';
import { describe, expect, it, vi } from 'vitest';

import { createPhotoMethods } from './photo.extensions';

const photo = { photo: new Blob(['x'], { type: 'image/jpeg' }), thumbnail: null };

function setUp() {
  const postForm = vi.fn().mockResolvedValue({ id: 'photo-1' });
  const methods = createPhotoMethods({} as HttpHelpers, postForm, '/service-orders');
  const sentForm = () => postForm.mock.calls[0]?.[1] as FormData;
  return { methods, postForm, sentForm };
}

describe('photo extensions: uploadPhoto', () => {
  it('sends the zone the photo was tagged with', async () => {
    const { methods, postForm, sentForm } = setUp();

    await methods.uploadPhoto('order-1', photo, { zone: 'front_right_door' });

    expect(postForm.mock.calls[0]?.[0]).toBe('/service-orders/order-1/photos');
    expect(sentForm().get('zone')).toBe('front_right_door');
  });

  it('sends no zone for a photo without one', async () => {
    const { methods, sentForm } = setUp();

    await methods.uploadPhoto('order-1', photo);
    expect(sentForm().has('zone')).toBe(false);
    expect(sentForm().has('file')).toBe(true);
  });

  it('keeps sending the slot of a guided shot, with no zone', async () => {
    const { methods, sentForm } = setUp();

    await methods.uploadPhoto('order-1', photo, { slot: 'front', caption: 'Frente' });

    expect(sentForm().get('slot')).toBe('front');
    expect(sentForm().get('caption')).toBe('Frente');
    expect(sentForm().has('zone')).toBe(false);
  });
});
