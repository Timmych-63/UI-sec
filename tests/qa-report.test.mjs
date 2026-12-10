import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parseBrain, parseFunctional, SHOP_COMMIT, SNAPSHOT, historicalBrain } from '../lib/qa-report.ts';
const valid={commit:SHOP_COMMIT,snapshot:SNAPSHOT,coverage:{discovered_regular_files:72,indexed:49,excluded:23,parse_errors:0,programmatic_component_documents:6,partial:true,reasons:{SENSITIVE_OR_GENERATED_PATH:16,UNSUPPORTED_FORMAT:7}},architecture_benchmark:{correct:7,questions:7},source_qa:{correct:2,questions:3}};
test('pinned historical coverage',()=>assert.deepEqual(parseBrain(JSON.stringify(valid)),historicalBrain));
test('other commit is rejected',()=>assert.throws(()=>parseBrain(JSON.stringify({...valid,commit:'other'}))));
test('inconsistent counts fail',()=>assert.throws(()=>parseBrain(JSON.stringify({...valid,coverage:{...valid.coverage,indexed:50}}))));
test('functional summary with BOM',()=>assert.equal(parseFunctional('\ufeff'+JSON.stringify({build:'PASS',startup:'PASS',functional_tests:'PASS',cleanup:'PASS',elapsed_seconds:27.63})).tests,'PASS'));
test('invalid status and negative elapsed rejected',()=>{assert.throws(()=>parseFunctional(JSON.stringify({build:'unknown',startup:'PASS',functional_tests:'PASS',cleanup:'PASS',elapsed_seconds:1})));assert.throws(()=>parseFunctional(JSON.stringify({build:'PASS',startup:'PASS',functional_tests:'PASS',cleanup:'PASS',elapsed_seconds:-1})))});
