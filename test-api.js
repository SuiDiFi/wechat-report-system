const axios = require('axios');

const BASE_URL = 'http://localhost:3001';

async function testVerifyCode(code) {
  console.log(`\n=== 测试激活码验证: ${code} ===`);
  try {
    const response = await axios.post(`${BASE_URL}/api/verify-code`, { code });
    console.log('✓ 验证成功:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('✗ 验证失败:', error.response?.data?.error || error.message);
    return null;
  }
}

async function testStartTask(target, reportType, accountCount, codeId) {
  console.log(`\n=== 测试启动任务 ===`);
  console.log(`目标: ${target}, 类型: ${reportType}, 账号数: ${accountCount}`);
  try {
    const response = await axios.post(`${BASE_URL}/api/start-task`, {
      target,
      reportType,
      accountCount,
      codeId
    });
    console.log('✓ 任务创建成功:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('✗ 任务创建失败:', error.response?.data?.error || error.message);
    return null;
  }
}

async function testAdminLogin(password) {
  console.log(`\n=== 测试管理员登录 ===`);
  try {
    const response = await axios.post(`${BASE_URL}/api/admin/login`, { password });
    console.log('✓ 登录成功:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('✗ 登录失败:', error.response?.data?.error || error.message);
    return null;
  }
}

async function testGetStats(token) {
  console.log(`\n=== 测试获取系统统计 ===`);
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${token}` }
    });
    console.log('✓ 获取成功:', JSON.stringify(response.data, null, 2));
    return response.data;
  } catch (error) {
    console.error('✗ 获取失败:', error.response?.data?.error || error.message);
    return null;
  }
}

async function main() {
  console.log('🚀 微信举报模拟器 API 测试脚本');
  console.log('='.repeat(50));

  const verifyResult = await testVerifyCode('DEMO-2026-TEST');
  
  if (verifyResult?.valid) {
    await testStartTask('test-user-001', '诈骗欺诈', 12, verifyResult.codeId);
    
    await testVerifyCode('DEMO-2026-TEST');
  }

  await testVerifyCode('INVALID-CODE-TEST');

  const loginResult = await testAdminLogin('admin123456');
  
  if (loginResult?.token) {
    await testGetStats(loginResult.token);
  }

  console.log('\n' + '='.repeat(50));
  console.log('🎉 测试完成!');
}

main().catch(console.error);