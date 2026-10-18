const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText, filename);
const { smtpSecurity, smtpErrorMessage } = require('../lib/smtp-connection.ts');
test('standard ports correct stale encryption settings without plaintext fallback', () => {
 assert.deepEqual(smtpSecurity(465,false),{secure:true,requireTLS:false});
 assert.deepEqual(smtpSecurity(587,true),{secure:false,requireTLS:true});
 assert.deepEqual(smtpSecurity(25,true),{secure:false,requireTLS:true});
 assert.deepEqual(smtpSecurity(2525,false),{secure:false,requireTLS:true});
 assert.deepEqual(smtpSecurity(2465,true),{secure:true,requireTLS:false});
});
test('server TLS failures are distinguished from protocol and login failures', () => {
 assert.match(smtpErrorMessage({code:'ESOCKET',message:'454 4.7.0 TLS not available due to local problem'}), /repair STARTTLS/);
 assert.match(smtpErrorMessage({code:'ESOCKET',message:'ssl:wrong version number'}), /does not match/);
 assert.match(smtpErrorMessage({code:'ECONNRESET',message:'read ECONNRESET'}), /repair the mail server/);
 assert.match(smtpErrorMessage({code:'EAUTH'}), /username and password/);
});
test('plaintext must be explicit and cannot use the implicit TLS port', () => {
 assert.deepEqual(smtpSecurity(25,false,true),{secure:false,requireTLS:false,ignoreTLS:true});
 assert.deepEqual(smtpSecurity(587,false,true),{secure:false,requireTLS:false,ignoreTLS:true});
 assert.throws(()=>smtpSecurity(465,true,true), /requires SSL/);
 assert.equal(smtpSecurity(587,false).requireTLS,true);
});
