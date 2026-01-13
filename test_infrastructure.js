// 基础架构测试脚本
// 这个脚本将测试应用程序的核心功能

const tests = [
  {
    name: "应用程序启动检查",
    test: () => {
      // 检查应用程序是否在运行
      return fetch('http://localhost:1420')
        .then(response => response.ok)
        .catch(() => false);
    }
  },
  {
    name: "前端资源加载检查", 
    test: () => {
      // 检查前端资源是否可以访问
      return fetch('http://localhost:1420/assets/')
        .then(response => response.status !== 404)
        .catch(() => false);
    }
  }
];

async function runTests() {
  console.log('🚀 开始基础架构测试...\n');
  
  let passed = 0;
  let failed = 0;
  
  for (const test of tests) {
    try {
      console.log(`⏳ 运行测试: ${test.name}`);
      const result = await test.test();
      
      if (result) {
        console.log(`✅ 通过: ${test.name}`);
        passed++;
      } else {
        console.log(`❌ 失败: ${test.name}`);
        failed++;
      }
    } catch (error) {
      console.log(`❌ 错误: ${test.name} - ${error.message}`);
      failed++;
    }
    console.log('');
  }
  
  console.log('📊 测试总结:');
  console.log(`   通过: ${passed}`);
  console.log(`   失败: ${failed}`);
  console.log(`   总计: ${passed + failed}`);
  
  if (failed === 0) {
    console.log('\n🎉 所有基础架构测试通过！');
    return true;
  } else {
    console.log('\n⚠️  部分测试失败，需要检查基础架构');
    return false;
  }
}

// 如果在 Node.js 环境中运行
if (typeof module !== 'undefined' && module.exports) {
  module.exports = { runTests };
} else {
  // 在浏览器中运行
  runTests();
}