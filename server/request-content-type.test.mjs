import test from 'node:test';
import assert from 'node:assert/strict';
import {isJsonContentType} from './request-content-type.mjs';

test('accepts JSON content type even for bodyless DELETE requests',()=>{
 assert.equal(isJsonContentType('application/json'),true);
 assert.equal(isJsonContentType('application/json; charset=utf-8'),true);
 assert.equal(isJsonContentType('Application/JSON'),true);
});

test('rejects non-JSON content types',()=>{
 assert.equal(isJsonContentType('text/plain'),false);
 assert.equal(isJsonContentType('application/json-patch+json'),false);
 assert.equal(isJsonContentType('application/jsonx'),false);
 assert.equal(isJsonContentType(undefined),false);
});
