export interface Product {
  id: string
  sku: string
  name: string
  description: string
  unit: string
  minimumStock: number
  active: boolean
  version: number
  createdBy: string
  updatedBy: string
  createdAt: string
  updatedAt: string
}

export interface ProductInput {
  sku: string
  name: string
  description: string
  unit: string
  minimumStock: number
}

export interface ProductRow extends Product {
  rowNumber: number
}
