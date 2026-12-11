//导入路由函数
import {createRouter,createWebHistory} from "vue-router";
import Login from '@/components/login/Login.vue';
import AppIndex from "@/components/app/AppIndex.vue";
import AppHome from "@/components/app/AppHome.vue";
import BillList from "@/components/app/BillList.vue";
import RoommateList from "@/components/app/RoommateList.vue";
import SettleList from "@/components/app/SettleList.vue";
//创建路由对象
const router = createRouter({
    history: createWebHistory(),
    routes:[
        //定义路由
        {
            path:'/login',
            name:'login',
            component:Login,
        },
        {
            path:'/',
            redirect:'/login', //重定向
        },
        {
            path:'/app/index',
            component:AppIndex,
            //注册子路由
            children:[
                {path: '/app/home',
                 component:AppHome,
                },
                {path: '/app/billList',
                component:BillList,
                },
                {path:'/app/roommateList',
                component:RoommateList,
                },
                {path:'/app/settleList',
                component:SettleList,
                },

            ]
        }

    ]
})



export default router;
