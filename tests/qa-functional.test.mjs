import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exactPassedCount, getFunctionalJob, startFunctionalJob, TESTS, PINNED_SHOP } from '../lib/qa-functional.ts';
import { SHOP_COMMIT } from '../lib/qa-report.ts';
test('matches plain and decorated pytest successful summaries',()=>{assert.equal(exactPassedCount('10 passed in 0.54s\n'),10);assert.equal(exactPassedCount('====== 10 passed in 0.54s ======\r\n'),10);});
test('mixed or missing summary is not a successful exact result',()=>{assert.equal(exactPassedCount('9 passed, 1 failed in 0.54s'),null);assert.equal(exactPassedCount('unavailable'),null);assert.equal(exactPassedCount('10 passed in 1.0s\n10 passed in 1.0s\n'),null);});
test('fixed selected functional tests and commit match',()=>{assert.equal(TESTS.length,9);assert.equal(PINNED_SHOP,SHOP_COMMIT);assert.equal(TESTS[0],'test_health.py');assert.ok(TESTS.every(t=>/^[a-z0-9_.:]+[a-z0-9_]$/.test(t)));});
test('missing repository fails without launching external commands',async()=>{const old=process.env.SEC_SHOP50_REPO;delete process.env.SEC_SHOP50_REPO;try{assert.equal(startFunctionalJob().status,'FAIL');const job=getFunctionalJob();assert.equal(job.cleanup,'NOT_RUN');assert.equal(job.passed,null);assert.equal(job.message,'Не задан SEC_SHOP50_REPO');}finally{if(old!==undefined)process.env.SEC_SHOP50_REPO=old;}});
