import { describe, expect, it } from 'vitest'
import { mount } from '@vue/test-utils'

import GoogleLoginButton from '../GoogleLoginButton.vue'

describe('GoogleLoginButton', () => {
  it('emits click when the user starts login', async () => {
    const wrapper = mount(GoogleLoginButton)

    await wrapper.get('button').trigger('click')

    expect(wrapper.emitted('click')).toHaveLength(1)
  })

  it('prevents duplicate interaction while loading', async () => {
    const wrapper = mount(GoogleLoginButton, {
      props: { loading: true },
    })

    expect(wrapper.get('button').attributes('disabled')).toBeDefined()
    expect(wrapper.get('button').attributes('aria-busy')).toBe('true')
    expect(wrapper.text()).toContain('Menghubungkan ke Google')
  })
})
