<template>
  <div class="user-center">
    <h2 class="page-title">个人中心</h2>
    
    <div v-if="isLoggedIn" class="user-container">
      <aside class="user-sidebar">
        <div class="user-card">
          <div class="user-avatar">👤</div>
          <h3 class="user-name">{{ userStore.user?.name }}</h3>
          <p class="user-email">{{ userStore.user?.email }}</p>
          <button class="logout-btn" @click="logout">退出登录</button>
        </div>
      </aside>
      
      <main class="user-content">
        <section class="user-section">
          <h3 class="section-title">我的订单</h3>
          
          <div v-if="orderStore.orders.length > 0" class="orders-list">
            <div v-for="order in orderStore.orders" :key="order.id" class="order-item-wrap">
              <div class="order-item">
                <div class="order-header">
                  <span class="order-id">订单号: {{ order.id }}</span>
                  <span :class="['order-status', order.status]">{{ getStatusText(order.status) }}</span>
                </div>

                <div class="order-content">
                  <span class="order-date">{{ order.date }}</span>
                  <span class="order-amount">¥{{ order.amount.toFixed(2) }}</span>
                </div>

                <div class="order-action">
                  <button class="detail-btn" @click="viewOrderDetail(order.id)">
                    {{ expandedOrderId === order.id ? '收起详情' : '查看详情' }}
                  </button>
                  <button
                    v-if="order.status === 'pending'"
                    class="cancel-btn"
                    @click="cancelOrder(order.id)"
                  >
                    取消订单
                  </button>
                </div>
              </div>

              <!-- 订单详情（点击“查看详情”展开） -->
              <div v-if="expandedOrderId === order.id" class="order-detail">
                <div class="detail-block">
                  <h4>商品清单</h4>
                  <div v-for="item in order.items" :key="item.id" class="detail-item">
                    <span>{{ item.name }}</span>
                    <span>¥{{ item.price.toFixed(2) }} × {{ item.quantity }}</span>
                  </div>
                </div>
                <div class="detail-block">
                  <h4>配送信息</h4>
                  <p>收货地址: {{ order.shippingAddress }}</p>
                  <p v-if="order.phone">联系电话: {{ order.phone }}</p>
                  <p v-if="order.delivery">
                    配送方式: {{ order.delivery === 'express' ? '快速配送（2-3天）' : '标准配送（5-7天）' }}
                  </p>
                  <p v-if="order.payment">
                    支付方式:
                    {{ order.payment === 'card' ? '信用卡/借记卡' : order.payment === 'wechat' ? '微信支付' : '支付宝' }}
                  </p>
                  <p v-if="order.trackingNumber">物流单号: {{ order.trackingNumber }}</p>
                </div>
              </div>
            </div>
          </div>
          
          <div v-else class="no-orders">
            暂无订单记录
          </div>
        </section>
        
        <section class="user-section">
          <h3 class="section-title">账户信息</h3>

          <div v-if="!isEditing" class="user-info">
            <div class="info-item">
              <span class="label">姓名:</span>
              <span class="value">{{ userStore.user?.name }}</span>
            </div>
            <div class="info-item">
              <span class="label">邮箱:</span>
              <span class="value">{{ userStore.user?.email }}</span>
            </div>
            <div class="info-item">
              <span class="label">电话:</span>
              <span class="value">{{ userStore.user?.phone }}</span>
            </div>
            <div class="info-item">
              <span class="label">地址:</span>
              <span class="value">{{ userStore.user?.address }}</span>
            </div>
          </div>

          <div v-else class="edit-form">
            <div class="form-group">
              <label>姓名:</label>
              <input v-model="profileForm.name" type="text" placeholder="请输入姓名" />
            </div>
            <div class="form-group">
              <label>邮箱:</label>
              <input v-model="profileForm.email" type="email" placeholder="请输入邮箱" />
            </div>
            <div class="form-group">
              <label>电话:</label>
              <input v-model="profileForm.phone" type="tel" placeholder="请输入电话" />
            </div>
            <div class="form-group">
              <label>地址:</label>
              <input v-model="profileForm.address" type="text" placeholder="请输入地址" />
            </div>
          </div>

          <div class="profile-actions">
            <button v-if="!isEditing" class="edit-btn" @click="editProfile">
              编辑个人信息
            </button>
            <template v-else>
              <button class="edit-btn" @click="saveProfile">保存</button>
              <button class="cancel-btn" @click="isEditing = false">取消</button>
            </template>
          </div>
        </section>
      </main>
    </div>
    
    <div v-else class="login-container">
      <div class="login-form">
        <h3>{{ isRegistering ? '注册账户' : '登录账户' }}</h3>

        <div class="form-group">
          <label>邮箱或用户名:</label>
          <input v-model="loginForm.username" type="text" placeholder="请输入邮箱或用户名" />
        </div>

        <div v-if="isRegistering" class="form-group">
          <label>邮箱:</label>
          <input v-model="registerForm.email" type="email" placeholder="请输入邮箱" />
        </div>

        <div class="form-group">
          <label>密码:</label>
          <input v-model="loginForm.password" type="password" placeholder="请输入密码" />
        </div>

        <p v-if="loginMessage" class="login-message">{{ loginMessage }}</p>

        <button class="login-btn" @click="handleAuth">
          {{ isRegistering ? '注册' : '登录' }}
        </button>

        <p class="signup-link">
          <button type="button" class="link-btn" @click="toggleAuthMode">
            {{ isRegistering ? '已有账户？返回登录' : '没有账户？注册新账户' }}
          </button>
        </p>
      </div>
    </div>
  </div>
</template>

<script setup lang="ts">
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useUserStore } from '../stores/user'
import { useOrderStore } from '../stores/orders'

const userStore = useUserStore()
const orderStore = useOrderStore()
const route = useRoute()
const router = useRouter()

// 使用stores中的状态
const isLoggedIn = userStore.isLoggedIn

const loginForm = ref({
  username: '',
  password: ''
})

// 注册 / 登录切换
const isRegistering = ref(false)
const registerForm = ref({ email: '' })
const loginMessage = ref('')

// 订单详情展开
const expandedOrderId = ref<string | null>(null)

// 个人信息编辑
const isEditing = ref(false)
const profileForm = ref({ name: '', email: '', phone: '', address: '' })

const getStatusText = (status: string) => {
  const statusMap: Record<string, string> = {
    pending: '待支付',
    processing: '待发货',
    shipped: '已发货',
    delivered: '已签收'
  }
  return statusMap[status] || '未知'
}

const login = () => {
  if (userStore.login(loginForm.value.username, loginForm.value.password)) {
    loginMessage.value = ''
    loginForm.value = { username: '', password: '' }
    // 登录成功后跳回原本受保护的页面（如 /checkout）
    const redirect = route.query.redirect as string | undefined
    if (redirect) router.push(redirect)
  } else {
    loginMessage.value = '请输入用户名和密码'
  }
}

const register = () => {
  const email = registerForm.value.email.trim() || `${loginForm.value.username.trim()}@example.com`
  if (userStore.register(loginForm.value.username, email, loginForm.value.password)) {
    loginMessage.value = ''
    loginForm.value = { username: '', password: '' }
    registerForm.value = { email: '' }
    isRegistering.value = false
    const redirect = route.query.redirect as string | undefined
    if (redirect) router.push(redirect)
  } else {
    loginMessage.value = '请填写用户名、邮箱和密码'
  }
}

const handleAuth = () => {
  if (isRegistering.value) register()
  else login()
}

const toggleAuthMode = () => {
  isRegistering.value = !isRegistering.value
  loginMessage.value = ''
}

const logout = () => {
  userStore.logout()
  router.push({ name: 'Home' })
}

const viewOrderDetail = (orderId: string) => {
  expandedOrderId.value = expandedOrderId.value === orderId ? null : orderId
}

const cancelOrder = (orderId: string) => {
  if (window.confirm('确定要取消该订单吗？')) {
    orderStore.cancelOrder(orderId)
    if (expandedOrderId.value === orderId) expandedOrderId.value = null
  }
}

const editProfile = () => {
  const user = userStore.user
  if (!user) return
  profileForm.value = {
    name: user.name,
    email: user.email,
    phone: user.phone,
    address: user.address
  }
  isEditing.value = true
}

const saveProfile = () => {
  if (!profileForm.value.name.trim()) {
    alert('姓名不能为空')
    return
  }
  userStore.updateProfile({ ...profileForm.value })
  isEditing.value = false
}
</script>

<style scoped>
.user-center {
  max-width: 1280px;
  margin: 0 auto;
  padding: 0 20px 40px;
}

.page-title {
  font-size: 32px;
  font-weight: 600;
  margin-bottom: 30px;
  color: #333;
}

.user-container {
  display: grid;
  grid-template-columns: 280px 1fr;
  gap: 30px;
}

.user-sidebar {
  height: fit-content;
  position: sticky;
  top: 100px;
}

.user-card {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  padding: 30px 20px;
  text-align: center;
}

.user-avatar {
  font-size: 64px;
  margin-bottom: 15px;
}

.user-name {
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 8px;
  color: #333;
}

.user-email {
  font-size: 14px;
  color: #999;
  margin: 0 0 20px;
  word-break: break-all;
}

.logout-btn {
  width: 100%;
  padding: 10px;
  background-color: #f5f5f5;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  color: #666;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
}

.logout-btn:hover {
  background-color: #ffebee;
  border-color: #f44336;
  color: #f44336;
}

.user-content {
  display: flex;
  flex-direction: column;
  gap: 30px;
}

.user-section {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 4px rgba(0, 0, 0, 0.1);
  padding: 30px;
}

.section-title {
  font-size: 18px;
  font-weight: 600;
  margin: 0 0 20px;
  color: #333;
}

.orders-list {
  display: flex;
  flex-direction: column;
  gap: 15px;
}

.order-item-wrap {
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  overflow: hidden;
}

.order-item {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 15px;
  transition: background-color 0.3s ease;
}

.order-item:hover {
  background-color: #f9f9f9;
}

.order-detail {
  padding: 15px 20px;
  background-color: #fafafa;
  border-top: 1px solid #e0e0e0;
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
}

.detail-block h4 {
  margin: 0 0 10px;
  font-size: 14px;
  color: #333;
}

.detail-item,
.detail-block p {
  display: flex;
  justify-content: space-between;
  gap: 10px;
  margin: 6px 0;
  font-size: 13px;
  color: #666;
}

.cancel-btn {
  padding: 8px 16px;
  margin-left: 8px;
  background-color: white;
  border: 1px solid #f44336;
  border-radius: 4px;
  color: #f44336;
  cursor: pointer;
  font-size: 14px;
  transition: all 0.3s ease;
}

.cancel-btn:hover {
  background-color: #f44336;
  color: white;
}

.order-header {
  display: flex;
  flex-direction: column;
  gap: 8px;
  flex: 1;
}

.order-id {
  font-weight: 600;
  color: #333;
}

.order-status {
  display: inline-block;
  padding: 4px 12px;
  border-radius: 20px;
  font-size: 12px;
  font-weight: 600;
  width: fit-content;
}

.order-status.pending {
  background-color: #fff3cd;
  color: #856404;
}

.order-status.processing {
  background-color: #d1ecf1;
  color: #0c5460;
}

.order-status.shipped {
  background-color: #d4edda;
  color: #155724;
}

.order-status.delivered {
  background-color: #d4edda;
  color: #155724;
}

.order-content {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  gap: 8px;
  flex: 1;
  text-align: right;
}

.order-date {
  font-size: 12px;
  color: #999;
}

.order-amount {
  font-size: 16px;
  font-weight: 600;
  color: #ff6b6b;
}

.order-action {
  margin-left: 20px;
  display: flex;
  align-items: center;
}

.profile-actions {
  display: flex;
  gap: 10px;
  align-items: center;
}

.edit-form {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.edit-form .form-group input {
  padding: 10px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 14px;
  width: 100%;
  box-sizing: border-box;
}

.edit-form .form-group input:focus {
  outline: none;
  border-color: #4caf50;
}

.login-message {
  color: #f44336;
  font-size: 13px;
  text-align: center;
  margin: -8px 0 16px;
}

.detail-btn {
  padding: 8px 16px;
  background-color: #4caf50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s ease;
}

.detail-btn:hover {
  background-color: #45a049;
}

.no-orders {
  text-align: center;
  padding: 40px 20px;
  color: #999;
  font-size: 14px;
}

.user-info {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 20px;
  margin-bottom: 20px;
}

.info-item {
  display: flex;
  flex-direction: column;
  gap: 8px;
}

.label {
  font-weight: 600;
  color: #555;
  font-size: 14px;
}

.value {
  color: #333;
}

.edit-btn {
  padding: 10px 20px;
  background-color: #4caf50;
  color: white;
  border: none;
  border-radius: 4px;
  cursor: pointer;
  font-size: 14px;
  transition: background-color 0.3s ease;
}

.edit-btn:hover {
  background-color: #45a049;
}

.login-container {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 400px;
}

.login-form {
  background-color: white;
  border-radius: 8px;
  box-shadow: 0 2px 8px rgba(0, 0, 0, 0.1);
  padding: 40px;
  width: 100%;
  max-width: 400px;
}

.login-form h3 {
  font-size: 20px;
  font-weight: 600;
  margin: 0 0 30px;
  text-align: center;
  color: #333;
}

.form-group {
  margin-bottom: 20px;
  display: flex;
  flex-direction: column;
}

.form-group label {
  font-weight: 600;
  margin-bottom: 8px;
  color: #555;
  font-size: 14px;
}

.form-group input {
  padding: 10px 12px;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  font-size: 14px;
  transition: border-color 0.3s ease;
}

.form-group input:focus {
  outline: none;
  border-color: #4caf50;
  box-shadow: 0 0 0 2px rgba(76, 175, 80, 0.1);
}

.login-btn {
  width: 100%;
  padding: 12px;
  background-color: #4caf50;
  color: white;
  border: none;
  border-radius: 4px;
  font-size: 16px;
  font-weight: 600;
  cursor: pointer;
  margin-bottom: 20px;
  transition: background-color 0.3s ease;
}

.login-btn:hover {
  background-color: #45a049;
}

.signup-link {
  text-align: center;
  font-size: 14px;
  color: #666;
  margin: 0;
}

.link-btn {
  background: none;
  border: none;
  padding: 0;
  color: #4caf50;
  text-decoration: none;
  font-weight: 600;
  font-size: 14px;
  cursor: pointer;
}

.link-btn:hover {
  color: #45a049;
}

@media (max-width: 768px) {
  .user-container {
    grid-template-columns: 1fr;
  }

  .user-sidebar {
    position: relative;
    top: 0;
  }

  .user-info,
  .edit-form {
    grid-template-columns: 1fr;
  }

  .order-item {
    flex-direction: column;
    align-items: flex-start;
  }

  .order-detail {
    flex-direction: column;
  }

  .order-content {
    align-items: flex-start;
    text-align: left;
  }

  .order-action {
    margin-left: 0;
    margin-top: 10px;
    width: 100%;
    display: flex;
    gap: 10px;
  }

  .detail-btn {
    width: 100%;
  }
}
</style>
