import {resolveCommand,plan} from './profiles.mjs';
import assert from 'node:assert/strict';
import test from 'node:test';
for(const [phrase,expected] of [['Кайдзен, включи режим разработки','development'],['Кайдзен включи игровой режим','gaming'],['Кайдзен, включи рабочий режим','work'],['включи рабочий режим',null],['Кайдзен включи что-нибудь',null]])test(phrase,()=>assert.equal(resolveCommand(phrase),expected));
test('skip running and duplicate apps',()=>assert.deepEqual(plan('work',{work:['A','B','b']},['a']),['B']));
