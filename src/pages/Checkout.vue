<template>
  <div class="checkout">
    <h2 class="page-title">订单结算</h2>

    <div v-if="!cartStore.isEmpty" class="checkout-container">
      <div class="checkout-main">
        <!-- 收货地址 -->
        <section class="form-section">
          <h3 class="section-title">收货地址</h3>

          <div class="form-row">
            <label>收货人:</label>
            <div class="form-field">
              <input v-model="orderForm.receiverName" type="text" placeholder="请输入收货人名字" />
              <p v-if="errors.receiverName" class="error-text">{{ errors.receiverName }}</p>
            </div>
          </div>

          <div class="form-row">
            <label>手机号码:</label>
            <div class="form-field">
              <input v-model="orderForm.phone" type="tel" placeholder="请输入手机号码" />
              <p v-if="errors.phone" class="error-text">{{ errors.phone }}</p>
            </div>
          </div>

          <div class="form-row">
            <label>收货地址:</label>
            <div class="form-field">
              <input v-model="orderForm.address" type="text" placeholder="请输入详细地址" />
              <p v-if="errors.address" class="error-text">{{ errors.address }}</p>
            </div>
          </div>

          <div class="form-row form-row-inline">
            <div class="form-field">
              <label>城市:</label>
              <input v-model="orderForm.city" type="text" placeholder="城市" />
              <p v-if="errors.city" class="error-text">{{ errors.city }}</p>
            </div>
            <div class="form-field">
              <label>邮编:</label>
              <input v-model="orderForm.postcode" type="text" placeholder="邮编（可选）" />
            </div>
          </div>
        </section>

        <!-- 配送方式 -->
        <section class="form-section">
          <h3 class="section-title">配送方式</h3>
          <label class="option-item">
            <input v-model="orderForm.delivery" type="radio" value="standard" />
            <span>标准配送（5-7天）- 免费</span>
          </label>
          <label class="option-item">
            <input v-model="orderForm.delivery" type="radio" value="express" />
            <span>快速配送（2-3天）- ¥10</span>
          </label>
        </section>

        <!-- 支付方式 -->
        <section class="form-section">
          <h3 class="section-title">支付方式</h3>
          <label class="option-item">
            <input v-model="orderForm.payment" type="radio" value="card" />
            <span>信用卡/借记卡</span>
          </label>
          <label class="option-item">
            <input v-model="orderForm.payment" type="radio" value="wechat" />
            <span>微信支付</span>
          </label>
          <label class="option-item">
            <input v-model="orderForm.payment" type="radio" value="alipay" />
            <span>支付宝</span>
          </label>
        </section>
      </div>

      <aside class="checkout-summary">
        <div class="summary-card">
          <h3>订单信息</h3>

          <div class="summary-item">
            <span>商品数量:</span>
            <span>{{ cartStore.cartCount }}</span>
          </div>

          <div class="summary-item">
            <span>商品总价:</span>
            <span>¥{{ subtotal.toFixed(2) }}</span>
          </div>

          <div v-if="couponDiscount > 0" class="summary-item discount">
            <span>优惠:</span>
            <span class="discount-amount">-¥{{ couponDiscount.toFixed(2) }}</span>
          </div>

          <div class="summary-item">
            <span>配送费:</span>
            <span>{{ shippingFee > 0 ? '¥' + shippingFee.toFixed(2) : '免费' }}</span>
          </div>

          <div class="summary-divider"></div>

          <div class="summary-total">
            <span>应付总额:</span>
            <span class="total-price">¥{{ totalAmount.toFixed(2) }}</span>
          </div>

          <button
            class="submit-btn"
            :class="{ disabled: !isFormReady }"
            :disabled="!isFormReady"
            @click="submitOrder"
          >
            {{ isFormReady ? '提交订单' : '请填写收货信息' }}
          </button>

          <router-link :to="{ name: 'Cart' }" class="back-cart">返回购物车</router-link>
        </div>
      </aside>
    </div>

    <div v-else class="empty-checkout">
      <p class="empty-text">购物车为空，请先选购商品。</p>
      <router-link :to="{ name: 'Home' }" class="back-home">返回首页</router-link>
    </div>
  </div>
</template>

<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useCartStore } from '../stores/cart'
import { useOrderStore } from '../stores/orders'
import { useUserStore } from '../stores/user'

const router = useRouter()
const cartStore = useCartStore()
const orderStore = useOrderStore()
const userStore = useUserStore()

// 结账表单（收货信息 + 配送/支付方式），登录用户自动带出已保存的信息
const orderForm = ref<{
  receiverName: string
  phone: string
  address: string
  city: string
  postcode: string
  delivery: 'standard' | 'express'
  payment: 'card' | 'wechat' | 'alipay'
}>({
  receiverName: userStore.user?.name || '',
  phone: userStore.user?.phone || '',
  address: userStore.user?.address || '',
  city: '',
  postcode: '',
  delivery: 'standard',
  payment: 'card'
})

// 表单校验错误提示
const errors = ref<Record<string, string>>({})

// 修正：用 computed 保持响应式（原写法直接赋值，购物车变化后金额不会更新）
const subtotal = computed(() => cartStore.cartTotal) // 商品总价
const couponDiscount = computed(() => cartStore.discountAmount) // 优惠金额
// 配送费：标准配送免费，快速配送¥10
const shippingFee = computed(() => {
  return orderForm.value.delivery === 'express' ? 10 : 0
})
// 应付总额 = 商品总价 - 优惠 + 配送费
const totalAmount = computed(() => {
  return subtotal.value - couponDiscount.value + shippingFee.value
})

// 手机号正则与 PDF 中 AI 辅助生成的验证逻辑保持一致
const phoneRegex = /^1[3-9]\d{9}$/

// 表单信息填写完整（必填项非空 + 手机号格式正确）时才能提交
const isFormReady = computed(() => {
  return (
    !!orderForm.value.receiverName.trim() &&
    phoneRegex.test(orderForm.value.phone.trim()) &&
    !!orderForm.value.address.trim() &&
    !!orderForm.value.city.trim()
  )
})

interface ValidationResult {
  isValid: boolean
  errors: Record<string, string>
}

// 表单验证（AI 辅助生成，人工 Review 后接入本项目）
const validateOrderForm = (form: {
  receiverName: string
  phone: string
  address: string
  city: string
}): ValidationResult => {
  const errs: Record<string, string> = {}
  // 验证收货人姓名
  if (!form.receiverName.trim()) {
    errs.receiverName = '请输入收货人姓名'
  }
  // 验证手机号（中国大陆 11 位手机号）
  if (!form.phone.trim()) {
    errs.phone = '请输入手机号码'
  } else if (!phoneRegex.test(form.phone.trim())) {
    errs.phone = '请输入正确的手机号码'
  }
  // 验证地址
  if (!form.address.trim()) {
    errs.address = '请输入收货地址'
  }
  // 验证城市
  if (!form.city.trim()) {
    errs.city = '请输入所在城市'
  }
  return {
    isValid: Object.keys(errs).length === 0,
    errors: errs
  }
}

const submitOrder = () => {
  const result = validateOrderForm(orderForm.value)
  errors.value = result.errors
  if (!result.isValid) return
  if (cartStore.isEmpty) return

  // 准备订单项目数据
  const orderItems = cartStore.items.map(item => ({
    id: item.id,
    name: item.name,
    price: item.price,
    quantity: item.quantity
  }))

  const shippingAddress = `${orderForm.value.city}，${orderForm.value.address}（${orderForm.value.receiverName} 收）`

  // 创建订单（附带配送/支付方式等扩展信息）
  const order = orderStore.createOrder(
    orderItems,
    totalAmount.value,
    shippingAddress,
    {
      receiverName: orderForm.value.receiverName,
      phone: orderForm.value.phone,
      postcode: orderForm.value.postcode,
      delivery: orderForm.value.delivery,
      payment: orderForm.value.payment
    }
  )

  // 清空购物车（含 localStorage）
  cartStore.clearCart()

  // 提示用户并跳转
  alert(`订单已提交！\n订单号：${order.id}`)
  router.push({ name: 'UserCenter' })
}
</script>

<style scoped>
.checkout {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 20px 40px;
}

.page-title {
  font-size: 32px;
  font-weight: 600;
  margin-bottom: 30px;
  color: #333;
  text-align: center;
}

.checkout-container {
  display: grid;
  grid-template-columns: 2fr 1fr;
  gap: 30px;
  align-items: start;
}

.checkout-main {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.form-section {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  padding: 24px 30px;
}

.section-title {
  font-size: 17px;
  font-weight: 600;
  margin: 0 0 20px;
  color: #333;
  text-align: center;
}

.form-row {
  display: flex;
  align-items: flex-start;
  justify-content: center;
  gap: 20px;
  margin-bottom: 20px;
}

.form-row:last-child {
  margin-bottom: 0;
}

.form-row > label {
  width: 90px;
  flex-shrink: 0;
  text-align: right;
  font-size: 14px;
  color: #555;
  padding-top: 10px;
}

.form-field {
  width: 320px;
}

.form-field input {
  width: 100%;
  box-sizing: border-box;
  padding: 10px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 14px;
  transition: border-color 0.3s ease;
}

.form-field input:focus {
  outline: none;
  border-color: #4caf50;
  box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

.form-row-inline {
  gap: 30px;
}

.form-row-inline .form-field {
  display: flex;
  align-items: center;
  gap: 12px;
  width: 240px;
}

.form-row-inline .form-field label {
  font-size: 14px;
  color: #555;
  white-space: nowrap;
}

.form-row-inline .form-field input {
  flex: 1;
  width: 120px;
}

.error-text {
  margin: 6px 0 0;
  font-size: 12px;
  color: #f44336;
}

.option-item {
  display: block;
  padding: 8px 0 8px 20%;
  font-size: 14px;
  color: #555;
  cursor: pointer;
}

.option-item input {
  margin-right: 8px;
  accent-color: #4caf50;
}

.checkout-summary {
  position: sticky;
  top: 100px;
}

.summary-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  padding: 20px;
}

.summary-card h3 {
  margin: 0 0 20px;
  font-size: 18px;
  font-weight: 600;
  text-align: center;
  color: #333;
}

.summary-item {
  display: flex;
  justify-content: space-between;
  margin-bottom: 12px;
  font-size: 14px;
  color: #666;
}

.discount-amount {
  color: #f44336;
  font-weight: 600;
}

.summary-divider {
  height: 1px;
  background-color: #e0e0e0;
  margin: 15px 0;
}

.summary-total {
  display: flex;
  justify-content: space-between;
  align-items: center;
  margin-bottom: 20px;
  font-size: 15px;
  font-weight: 600;
}

.total-price {
  color: #ff6b6b;
  font-size: 20px;
}

.submit-btn {
  width: 100%;
  padding: 12px;
  background-color: #4caf50;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  margin-bottom: 10px;
  transition: background-color 0.3s ease;
}

.submit-btn:hover {
  background-color: #45a049;
}

.submit-btn.disabled {
  background-color: #bdbdbd;
  cursor: not-allowed;
}

.submit-btn.disabled:hover {
  background-color: #bdbdbd;
}

.back-cart {
  display: block;
  text-align: center;
  color: #4caf50;
  text-decoration: none;
  font-size: 14px;
  padding: 8px 0;
}

.back-cart:hover {
  color: #45a049;
}

.empty-checkout {
  text-align: center;
  padding: 60px 20px;
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
}

.empty-text {
  font-size: 18px;
  color: #999;
  margin-bottom: 20px;
}

.back-home {
  display: inline-block;
  color: #4caf50;
  text-decoration: none;
  padding: 10px 20px;
  border: 1px solid #4caf50;
  border-radius: 4px;
  transition: all 0.3s ease;
}

.back-home:hover {
  background-color: #4caf50;
  color: white;
}

@media (max-width: 768px) {
  .checkout-container {
    grid-template-columns: 1fr;
  }

  .form-row {
    flex-direction: column;
    align-items: stretch;
    gap: 8px;
  }

  .form-row > label {
    width: auto;
    text-align: left;
    padding-top: 0;
  }

  .form-field,
  .form-row-inline .form-field {
    width: 100%;
  }

  .option-item {
    padding-left: 0;
  }

  .checkout-summary {
    position: relative;
    top: 0;
  }
}
</style>
