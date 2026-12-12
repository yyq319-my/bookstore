import { defineStore } from 'pinia'
import { ref, computed, watch } from 'vue'
import type { Product } from './products'

export interface CartItem extends Product {
  quantity: number
}

export const useCartStore = defineStore('cart', () => {
  // State
  const items = ref<CartItem[]>([])
  const couponCode = ref('')

  // PBL 子任务1：从 localStorage 恢复购物车数据
  const savedItems = localStorage.getItem('cart-items')
  if (savedItems) {
    try {
      items.value = JSON.parse(savedItems)
    } catch (e) {
      console.error('购物车数据解析失败', e)
    }
  }

  // 深度监听 items 变化并自动保存（deep: true 才能监听 quantity 等内部属性变化）
  watch(
    items,
    newItems => {
      localStorage.setItem('cart-items', JSON.stringify(newItems))
    },
    { deep: true }
  )

  // PBL 扩展挑战：跨标签页同步——监听 storage 事件
  // storage 事件只在“其他”标签页修改 localStorage 时触发，不会与上面的 watch 形成循环
  window.addEventListener('storage', event => {
    if (event.key === 'cart-items' && event.newValue) {
      try {
        items.value = JSON.parse(event.newValue)
      } catch (e) {
        console.error('购物车数据解析失败', e)
      }
    }
  })

  // AI 辅助 Review 第3点：轻提示（方案 A 保持数量为 1 + Toast 提示）
  const toastMessage = ref('')
  let toastTimer: ReturnType<typeof setTimeout> | undefined
  const showToast = (message: string) => {
    toastMessage.value = message
    if (toastTimer) clearTimeout(toastTimer)
    toastTimer = setTimeout(() => {
      toastMessage.value = ''
    }, 2000)
  }

  // 可用优惠券列表（模拟数据）
  const availableCoupons = ref([
    { code: 'SAVE10', type: 'fixed', value: 10, minAmount: 50, description: '满50减10' },
    { code: 'SAVE20', type: 'percent', value: 0.2, minAmount: 100, description: '满100打8折' },
    { code: 'NEWUSER', type: 'fixed', value: 15, minAmount: 0, description: '新用户立减15' }
  ])

  // Getters
  const cartCount = computed(() => {
    return items.value.reduce((sum, item) => sum + item.quantity, 0)
  })

  const cartTotal = computed(() => {
    return items.value.reduce((sum, item) => sum + item.price * item.quantity, 0)
  })

  const isEmpty = computed(() => {
    return items.value.length === 0
  })

  // 优惠金额计算（依赖 cartTotal）
  const discountAmount = computed(() => {
    const coupon = availableCoupons.value.find(c => c.code === couponCode.value)
    if (!coupon) return 0
    if (cartTotal.value < coupon.minAmount) return 0
    if (coupon.type === 'fixed') return coupon.value
    if (coupon.type === 'percent') return cartTotal.value * coupon.value
    return 0
  })

  // 应付总额（含优惠，保证不为负数）
  const finalTotal = computed(() => {
    const total = cartTotal.value - discountAmount.value
    return total > 0 ? total : 0
  })

  // Actions
  const addToCart = (product: Product, quantity: number = 1) => {
    // AI 辅助 Review：数量下限防御
    if (quantity < 1) quantity = 1
    const existingItem = items.value.find(item => item.id === product.id)

    if (existingItem) {
      // AI 辅助 Review：库存上限钳制
      if (existingItem.quantity + quantity > existingItem.stock) {
        existingItem.quantity = existingItem.stock
        console.warn('已达最大库存')
      } else {
        existingItem.quantity += quantity
      }
    } else {
      const safeQuantity = Math.min(quantity, product.stock)
      if (safeQuantity < quantity) console.warn('已达最大库存')
      items.value.push({
        ...product,
        quantity: safeQuantity
      })
    }
  }

  const removeFromCart = (productId: number) => {
    const index = items.value.findIndex(item => item.id === productId)
    if (index > -1) {
      items.value.splice(index, 1)
    }
  }

  const updateQuantity = (productId: number, quantity: number) => {
    const item = items.value.find(i => i.id === productId)
    if (item && quantity > 0) {
      item.quantity = quantity
    }
  }

  const increaseQuantity = (productId: number) => {
    const item = items.value.find(i => i.id === productId)
    if (item) {
      item.quantity++
    }
  }

  const decreaseQuantity = (productId: number) => {
    const item = items.value.find(i => i.id === productId)
    if (item && item.quantity > 1) {
      item.quantity--
    } else if (item) {
      // 数量为 1 时点“-”：方案 A 保持为 1，并 Toast 提示
      showToast('数量不能少于 1')
    }
  }

  const clearCart = () => {
    items.value = []
  }

  const getCartItems = () => {
    return items.value
  }

  // 应用优惠券
  const applyCoupon = (code: string) => {
    const coupon = availableCoupons.value.find(c => c.code === code)
    if (coupon) {
      couponCode.value = code
      return true
    }
    return false
  }

  const removeCoupon = () => {
    couponCode.value = ''
  }

  return {
    items,
    couponCode,
    toastMessage,
    availableCoupons,
    cartCount,
    cartTotal,
    isEmpty,
    discountAmount,
    finalTotal,
    addToCart,
    removeFromCart,
    updateQuantity,
    increaseQuantity,
    decreaseQuantity,
    clearCart,
    getCartItems,
    applyCoupon,
    removeCoupon
  }
})
