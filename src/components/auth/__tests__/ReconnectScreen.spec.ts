import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ReconnectScreen from '@/components/auth/ReconnectScreen.vue'

describe('ReconnectScreen', () => {
  it('renders only reconnect controls without spreadsheet data', async () => {
    const wrapper = mount(ReconnectScreen)

    expect(wrapper.text()).toContain('Sesi Google berakhir')
    expect(wrapper.text()).not.toContain('Kelola produk')
    await wrapper.get('button').trigger('click')
    expect(wrapper.emitted('reconnect')).toHaveLength(1)
  })

  it('disables actions while reconnecting', () => {
    const wrapper = mount(ReconnectScreen, { props: { loading: true } })

    expect(
      wrapper.findAll('button').every((button) => button.attributes('disabled') !== undefined),
    ).toBe(true)
    expect(wrapper.text()).toContain('Menghubungkan kembali')
  })
})
