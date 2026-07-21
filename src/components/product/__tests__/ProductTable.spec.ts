import { mount } from '@vue/test-utils'
import { describe, expect, it } from 'vitest'

import ProductTable from '@/components/product/ProductTable.vue'
import type { Product } from '@/types/product'

const product = (overrides: Partial<Product>): Product => ({
  id: 'product-1',
  sku: 'KOP-01',
  name: 'Kopi Arabika',
  description: 'Biji kopi lokal',
  unit: 'pack',
  minimumStock: 2,
  active: true,
  version: 1,
  createdBy: 'user-1',
  updatedBy: 'user-1',
  createdAt: '2026-01-01T00:00:00.000Z',
  updatedAt: '2026-01-01T00:00:00.000Z',
  ...overrides,
})

const products = [
  product({}),
  product({ id: 'product-2', sku: 'TEH-01', name: 'Teh Hijau', description: 'Minuman daun' }),
]

describe('ProductTable', () => {
  it('filters products locally by SKU, name, and description', async () => {
    const wrapper = mount(ProductTable, { props: { products } })
    const search = wrapper.get('input[type="search"]')

    await search.setValue('teh-01')
    expect(wrapper.text()).toContain('Teh Hijau')
    expect(wrapper.text()).not.toContain('Kopi Arabika')

    await search.setValue('biji kopi')
    expect(wrapper.text()).toContain('Kopi Arabika')
    expect(wrapper.text()).not.toContain('Teh Hijau')
  })

  it('distinguishes no search results from an empty product list', async () => {
    const wrapper = mount(ProductTable, { props: { products } })

    await wrapper.get('input[type="search"]').setValue('tidak ada')
    expect(wrapper.text()).toContain('Produk tidak ditemukan')
    expect(wrapper.text()).not.toContain('Belum ada produk')

    await wrapper.setProps({ products: [] })
    expect(wrapper.text()).toContain('Belum ada produk')
    expect(wrapper.find('input[type="search"]').exists()).toBe(false)
  })
})
