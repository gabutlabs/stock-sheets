import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import PrivacyPolicyView from '@/views/PrivacyPolicyView.vue'

describe('PrivacyPolicyView', () => {
  const mountView = () =>
    mount(PrivacyPolicyView, {
      global: {
        stubs: {
          RouterLink: { template: '<a><slot /></a>' },
          ThemeToggle: true,
        },
      },
    })

  it('menjelaskan akses, penggunaan, dan penyimpanan data Google', () => {
    const wrapper = mountView()

    expect(wrapper.get('h1').text()).toBe('Kebijakan Privasi')
    expect(wrapper.text()).toContain(
      'tidak memiliki server aplikasi atau basis data milik pengembang',
    )
    expect(wrapper.text()).toContain('sessionStorage')
    expect(wrapper.text()).toContain('localStorage')
    expect(wrapper.text()).toContain('ID, nama, tautan spreadsheet')
    expect(wrapper.text()).toContain('persyaratan Penggunaan Terbatas')
  })

  it('menyediakan petunjuk penghapusan dan pencabutan akses', () => {
    const wrapper = mountView()

    expect(wrapper.text()).toContain('Keluar dari akun akan menghapus token')
    expect(wrapper.text()).toContain('halaman izin Akun Google')
    expect(wrapper.findAll('a')).toHaveLength(4)
  })
})
