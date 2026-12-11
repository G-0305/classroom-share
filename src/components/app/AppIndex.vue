<template>
  <!--寝室水电费AA账本的首页框架-->
  <el-container class="index">
    <el-header class="header">
      <el-row>
        <!--左侧logo区域-->
        <el-col :span="12" class="logo-container">
          <div class="logo">AA</div>
          <span class="title">寝室水电费 AA 账本</span>
        </el-col>
        <!--右侧用户信息区域-->
        <el-col :span="12" class="user">
          <span>{{userInfo.userName}}</span>&nbsp;&nbsp;
          <el-tag size="small" effect="plain" round>{{userInfo.roomNo}}</el-tag>&nbsp;&nbsp;
          <el-link underline="never" type="primary" @click="logout">
            <el-icon><switch-button /></el-icon>
          </el-link>
        </el-col>
      </el-row>
    </el-header>
    <el-container class="container">
      <el-aside class="lefter">
        <el-scrollbar>
          <el-menu
            class="el-menu-vertical"
            :default-active="$route.path"
            background-color="#324057"
            text-color="#fff"
            active-text-color="#409eff">
            <!--账目总览-->
            <el-sub-menu index="1">
              <template #title>
                <el-icon><DataLine /></el-icon>账目总览
              </template>
              <router-link to="/app/home">
                <el-menu-item index="/app/home">
                  <el-icon><HomeFilled /></el-icon>首页概览
                </el-menu-item>
              </router-link>
            </el-sub-menu>
            <!--费用管理-->
            <el-sub-menu index="2">
              <template #title>
                <el-icon><Tickets /></el-icon>费用管理
              </template>
              <router-link to="/app/billList">
                <el-menu-item index="/app/billList">
                  <el-icon><List /></el-icon>账单管理
                </el-menu-item>
              </router-link>
              <router-link to="/app/settleList">
                <el-menu-item index="/app/settleList">
                  <el-icon><Money /></el-icon>费用对账
                </el-menu-item>
              </router-link>
            </el-sub-menu>
            <!--成员管理-->
            <el-sub-menu index="3">
              <template #title>
                <el-icon><User /></el-icon>成员管理
              </template>
              <router-link to="/app/roommateList">
                <el-menu-item index="/app/roommateList">
                  <el-icon><Avatar /></el-icon>室友管理
                </el-menu-item>
              </router-link>
            </el-sub-menu>
            <el-menu-item index="4" @click="logout">
              <el-icon><SwitchButton /></el-icon>退出系统
            </el-menu-item>
          </el-menu>
        </el-scrollbar>
      </el-aside>
      <el-main class="content">
        <el-scrollbar>
          <!--通过router-view加载其他组件-->
          <router-view></router-view>
        </el-scrollbar>
      </el-main>
    </el-container>
  </el-container>
</template>


<script>
//注意：选项式api，不需要在<script>里面使用setup,兼容vue2.x写法

//引入路由实例(从封装的myRouter.js中导入)
import router from "@/router/myRouter.js";
import {List, DataLine} from "@element-plus/icons-vue";

export default {
  name: "AppIndex",
  components: {List, DataLine},
  //定义响应数据
  data:function () {
    return {
      userInfo: {
        id: '',
        loginId: '',
        userName: '',
        roomNo: ''
      }
    }
  },
  //使用生命周期函数
  mounted() {
    //获得登录用户信息
    //通过this引用data中定义的数据
    if(JSON.parse(sessionStorage.getItem('userInfo')) != null){
      this.userInfo = JSON.parse(sessionStorage.getItem('userInfo'))
    }

    //路由到默认首页页面
    router.push("/app/home")
  },
  methods:{
    logout:function () {
      sessionStorage.removeItem('userInfo')
      router.replace('/')
    }
  }
}
</script>

<style scoped>
/*定义index页面的布局及样式*/
.index {
  width: 100%;
  height: 100%;
}
/*头部样式*/
.header {
  box-sizing: border-box;
  width: 100%;
  height: 72px;
  min-width: 600px;
  padding: 5px;
  background: #324057;
  color: #fff;
  border-bottom: 1px solid #324057;
}
.logo-container {
  line-height: 60px;
  min-width: 400px;
  display: flex;
  align-items: center;
}
.logo {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 44px;
  width: 44px;
  margin-right: 10px;
  border-radius: 12px;
  font-size: 16px;
  font-weight: 700;
  letter-spacing: 1px;
  color: #fff;
  background: linear-gradient(135deg, #2f6fed, #35c4b5);
  box-shadow: 0 6px 16px rgba(47, 111, 237, 0.4);
}
.title {
  font-size: 22px;
  letter-spacing: 3px;
}
.user {
  line-height: 60px;
  text-align: right;
  float: right;
  padding-right: 20px;
}

.container{
  box-sizing: border-box;
  width: 100%;
  height: calc(100% - 72px);
}

/*左侧菜单样式*/
.lefter {
  box-sizing: border-box;
  width: 220px;
  min-height: 100%;
  margin: 0;
  padding: 0;
  background-color: #324057;
}
.el-menu {
  border: none;
}

.el-menu-vertical:not(.el-menu--collapse) {
  width: 220px;
  min-height: 400px;
  margin: 0;
  padding: 0;

}
.el-menu-vertical {
  margin: 0;
  width: 220px;
  margin: 0;
  padding: 0;

}
.el-submenu .el-menu-item {
  min-width: 220px;
}
.el-menu-item{
  width: 220px;
}
a {
  text-decoration: none;
}

.el-menu-item.is-active{
  background-color: #296a4d;
}

.content {
  padding: 20px;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
}
</style>
