import assert from 'node:assert/strict'
import fs from 'node:fs'
import test from 'node:test'
const read=path=>fs.readFileSync(new URL(`../${path}`,import.meta.url),'utf8')

test('global SOS auth guard is mounted and intercepts only create-account submits',()=>{
 const layout=read('src/app/layout.jsx')
 const guard=read('src/components/SOSAuthConfirmationGuard.jsx')
 assert.match(layout,/SOSAuthConfirmationGuard/)
 assert.match(guard,/document\.addEventListener\('submit',handle,true\)/)
 assert.match(guard,/create account\|create citizen account\|create hero account\|create\.\*account/i)
 assert.match(guard,/if\(!allowed\|\|!createMode\)return/)
})

test('SOS signup returns to the correct customer or Hero-claim route and does not immediately password-sign-in',()=>{
 const guard=read('src/components/SOSAuthConfirmationGuard.jsx')
 assert.match(guard,/\/auth\/v1\/signup\?redirect_to=/)
 assert.match(guard,/path\.startsWith\('\/hero\/claim'\)\?'\/hero\/claim':'\/app'/)
 assert.match(guard,/if\(d\.access_token\)/)
 assert.doesNotMatch(guard,/grant_type=password/)
 assert.match(guard,/live Auth configuration requires email confirmation/i)
})

test('SOS confirmation guard supports resend and same-email sign-in after confirmation',()=>{
 const guard=read('src/components/SOSAuthConfirmationGuard.jsx')
 assert.match(guard,/\/auth\/v1\/resend\?redirect_to=/)
 assert.match(guard,/type:'signup',email/)
 assert.match(guard,/I confirmed — sign in/)
 assert.match(guard,/Do not create a second account/)
})

test('a shown password still signs up; missing details never open the Confirm screen',()=>{
 const guard=read('src/components/SOSAuthConfirmationGuard.jsx')
 const pw=read('src/components/PasswordInput.jsx')
 assert.match(pw,/data-password-field/,'password box keeps its wrapper marker')
 assert.match(guard,/\[data-password-field\] input/,'finds the password even after Show turns it into a text box')
 assert.match(guard,/!inPasswordField\(input\)/,'the shown password is never read as the name')
 assert.doesNotMatch(guard,/setError\('Enter a valid email and an 8\+ character password\.'\);setOpen\(true\)/,'bad input does not open the Confirm screen')
 assert.match(guard,/reportValidity\(\)/,'points at the box that needs fixing')
})
