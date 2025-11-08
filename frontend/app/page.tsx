"use client";

import dynamic from "next/dynamic";

// 动态加载以确保仅在客户端渲染，避免 RSC 序列化内容泄漏到页面
const FoodApp = dynamic(() => import("../components/FoodApp").then(m => m.FoodApp), {
  ssr: false,
});

export default function Page() {
  return (
    <div className="space-y-6">
      <div className="section-title">SUPPLY CHAIN MONITORING SYSTEM</div>
      <FoodApp />
    </div>
  );
}


