const axios = require('axios');

const BASE_URL = 'http://localhost:3001';
let testResults = [];
let adminToken = null;

function logTest(name, passed, message = '') {
  const status = passed ? '✅ PASS' : '❌ FAIL';
  console.log(`${status} ${name}`);
  if (message) console.log(`   ${message}`);
  testResults.push({ name, passed, message });
}

async function testVerifyCodeValid() {
  try {
    const response = await axios.post(`${BASE_URL}/api/verify-code`, { code: 'DEMO-2026-TEST' });
    logTest('激活码验证-有效码', response.data.valid === true, 
      `剩余次数: ${response.data.remainingUses}`);
    return response.data;
  } catch (error) {
    logTest('激活码验证-有效码', false, error.response?.data?.error || error.message);
    return null;
  }
}

async function testVerifyCodeInvalid() {
  try {
    await axios.post(`${BASE_URL}/api/verify-code`, { code: 'INVALID-CODE-XXX' });
    logTest('激活码验证-无效码', false, '预期失败但成功');
  } catch (error) {
    logTest('激活码验证-无效码', error.response?.data?.error === '激活码无效或已失效');
  }
}

async function testVerifyCodeEmpty() {
  try {
    await axios.post(`${BASE_URL}/api/verify-code`, {});
    logTest('激活码验证-空码', false, '预期失败但成功');
  } catch (error) {
    logTest('激活码验证-空码', error.response?.status === 400);
  }
}

async function testStartTask(codeId) {
  try {
    const response = await axios.post(`${BASE_URL}/api/start-task`, {
      target: 'test-target-001',
      reportType: '诈骗欺诈',
      accountCount: 12,
      codeId
    });
    logTest('启动任务-正常', response.data.success === true, `任务ID: ${response.data.taskId}`);
    return response.data.taskId;
  } catch (error) {
    logTest('启动任务-正常', false, error.response?.data?.error || error.message);
    return null;
  }
}

async function testStartTaskMissingParams() {
  try {
    await axios.post(`${BASE_URL}/api/start-task`, { target: 'test' });
    logTest('启动任务-缺少参数', false, '预期失败但成功');
  } catch (error) {
    logTest('启动任务-缺少参数', error.response?.status === 400);
  }
}

async function testUpdateTask(taskId) {
  try {
    const response = await axios.post(`${BASE_URL}/api/update-task`, {
      taskId,
      status: 'completed',
      successCount: 10,
      failCount: 2
    });
    logTest('更新任务状态', response.data.success === true);
  } catch (error) {
    logTest('更新任务状态', false, error.response?.data?.error || error.message);
  }
}

async function testAdminLogin() {
  try {
    const response = await axios.post(`${BASE_URL}/api/admin/login`, { password: 'admin123456' });
    logTest('管理员登录-正确密码', response.data.success === true && response.data.token);
    adminToken = response.data.token;
    return response.data.token;
  } catch (error) {
    logTest('管理员登录-正确密码', false, error.response?.data?.error || error.message);
    return null;
  }
}

async function testAdminLoginWrongPassword() {
  try {
    await axios.post(`${BASE_URL}/api/admin/login`, { password: 'wrong-password' });
    logTest('管理员登录-错误密码', false, '预期失败但成功');
  } catch (error) {
    logTest('管理员登录-错误密码', error.response?.status === 401);
  }
}

async function testAdminLoginEmpty() {
  try {
    await axios.post(`${BASE_URL}/api/admin/login`, {});
    logTest('管理员登录-空密码', false, '预期失败但成功');
  } catch (error) {
    logTest('管理员登录-空密码', error.response?.status === 400);
  }
}

async function testGetStats() {
  if (!adminToken) {
    logTest('获取系统统计-未授权', false, '缺少令牌');
    return;
  }
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest('获取系统统计', 
      typeof response.data === 'object' && response.data.codes && response.data.tasks);
  } catch (error) {
    logTest('获取系统统计', false, error.response?.data?.error || error.message);
  }
}

async function testGetCodes() {
  if (!adminToken) {
    logTest('获取激活码列表-未授权', false, '缺少令牌');
    return;
  }
  try {
    const response = await axios.get(`${BASE_URL}/api/admin/codes`, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest('获取激活码列表', Array.isArray(response.data));
  } catch (error) {
    logTest('获取激活码列表', false, error.response?.data?.error || error.message);
  }
}

async function testGenerateCodes() {
  if (!adminToken) {
    logTest('生成激活码-未授权', false, '缺少令牌');
    return;
  }
  try {
    const response = await axios.post(`${BASE_URL}/api/admin/codes`, {
      count: 3,
      maxUses: 10
    }, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest('生成激活码', response.data.success === true && response.data.codes.length === 3);
    return response.data.codes;
  } catch (error) {
    logTest('生成激活码', false, error.response?.data?.error || error.message);
    return null;
  }
}

async function testUpdateCodeStatus(codeId, status) {
  if (!adminToken) {
    logTest(`更新激活码状态-${status}-未授权`, false, '缺少令牌');
    return;
  }
  try {
    const response = await axios.patch(`${BASE_URL}/api/admin/codes/${codeId}`, { status }, {
      headers: { Authorization: `Bearer ${adminToken}` }
    });
    logTest(`更新激活码状态-${status}`, response.data.success === true);
  } catch (error) {
    logTest(`更新激活码状态-${status}`, false, error.response?.data?.error || error.message);
  }
}

async function testUnauthorizedAccess() {
  try {
    await axios.get(`${BASE_URL}/api/admin/stats`);
    logTest('未授权访问管理接口', false, '预期失败但成功');
  } catch (error) {
    logTest('未授权访问管理接口', error.response?.status === 401);
  }
}

async function testInvalidToken() {
  try {
    await axios.get(`${BASE_URL}/api/admin/stats`, {
      headers: { Authorization: 'Bearer invalid-token-12345' }
    });
    logTest('无效令牌访问', false, '预期失败但成功');
  } catch (error) {
    logTest('无效令牌访问', error.response?.status === 403);
  }
}

async function testFullWorkflow() {
  console.log('\n🚀 测试完整业务流程');
  console.log('='.repeat(50));

  const verifyResult = await testVerifyCodeValid();
  if (!verifyResult?.valid) {
    logTest('完整流程-激活码验证失败', false);
    return;
  }

  const taskId = await testStartTask(verifyResult.codeId);
  if (!taskId) {
    logTest('完整流程-任务创建失败', false);
    return;
  }

  await testUpdateTask(taskId);

  const verifyAgain = await testVerifyCodeValid();
  if (verifyAgain) {
    logTest('完整流程-验证使用后剩余次数', verifyAgain.remainingUses === verifyResult.remainingUses - 1);
  }

  await testAdminLogin();
  
  if (adminToken) {
    await testGetStats();
    const newCodes = await testGenerateCodes();
    if (newCodes && newCodes.length > 0) {
      await testUpdateCodeStatus(newCodes[0].id, 'disabled');
    }
  }

  console.log('='.repeat(50));
}

async function main() {
  console.log('🔒 安全与功能自动化测试');
  console.log('='.repeat(50));

  await testVerifyCodeValid();
  await testVerifyCodeInvalid();
  await testVerifyCodeEmpty();

  await testStartTaskMissingParams();

  await testAdminLoginWrongPassword();
  await testAdminLoginEmpty();

  await testUnauthorizedAccess();
  await testInvalidToken();

  await testFullWorkflow();

  console.log('\n📊 测试结果汇总');
  console.log('='.repeat(50));
  
  const passed = testResults.filter(r => r.passed).length;
  const total = testResults.length;
  const percent = ((passed / total) * 100).toFixed(1);

  console.log(`通过: ${passed} / ${total} (${percent}%)`);
  
  const failed = testResults.filter(r => !r.passed);
  if (failed.length > 0) {
    console.log('\n❌ 失败的测试:');
    failed.forEach(r => console.log(`  - ${r.name}: ${r.message || '未知错误'}`));
  }

  console.log('\n🎉 测试完成!');
  
  if (failed.length === 0) {
    process.exit(0);
  } else {
    process.exit(1);
  }
}

main().catch(error => {
  console.error('测试脚本执行失败:', error);
  process.exit(1);
});