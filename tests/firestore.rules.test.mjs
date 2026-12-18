import { initializeTestEnvironment, assertSucceeds, assertFails } from '@firebase/rules-unit-testing';
import firebase from 'firebase/compat/app';
import 'firebase/compat/firestore';
import fs from 'fs';

let passed = 0, failed = 0;
const failures = [];

async function t(name, fn) {
    try { await fn(); passed++; console.log(`✅ ${name}`); }
    catch (e) { failed++; failures.push(name); console.log(`❌ ${name}\n   ${e.message}`); }
}

const HASH_A = 'a'.repeat(64);
const HASH_B = 'b'.repeat(64);
const HASH_C = 'c'.repeat(64);
const ST = firebase.firestore.FieldValue.serverTimestamp();

async function main() {
    const testEnv = await initializeTestEnvironment({
        projectId: 'lidysync-test',
        firestore: {
            rules: fs.readFileSync('firestore.rules', 'utf8'),
            host: '127.0.0.1',
            port: 8080
        }
    });

    async function seed() {
        await testEnv.clearFirestore();
        await testEnv.withSecurityRulesDisabled(async (ctx) => {
            const db = ctx.firestore();
            await db.collection('users').doc('alice').set({ username: 'alice', authUid: 'uid-alice', pin: HASH_A, deviceId: 'd', tags: [], isBanned: false, banReason: '', lastMsgAt: new Date(Date.now() - 2000) });
            await db.collection('authIndex').doc('uid-alice').set({ username: 'alice' });

            await db.collection('users').doc('carol').set({ username: 'carol', authUid: 'uid-carol', pin: HASH_A, deviceId: 'd', tags: ['DEV'], isBanned: false, banReason: '', lastMsgAt: new Date(Date.now() - 2000) });
            await db.collection('authIndex').doc('uid-carol').set({ username: 'carol' });

            await db.collection('users').doc('dave').set({ username: 'dave', authUid: 'uid-dave', pin: HASH_A, deviceId: 'd', tags: ['MOD'], isBanned: false, banReason: '', lastMsgAt: new Date(Date.now() - 2000) });
            await db.collection('authIndex').doc('uid-dave').set({ username: 'dave' });

            await db.collection('users').doc('erin').set({ username: 'erin', authUid: 'uid-erin', pin: HASH_A, deviceId: 'd', tags: ['OWNER'], isBanned: false, banReason: '', lastMsgAt: new Date(Date.now() - 2000) });
            await db.collection('authIndex').doc('uid-erin').set({ username: 'erin' });

            await db.collection('users').doc('legacy').set({ username: 'legacy', authUid: 'uid-legacy', pin: HASH_A, deviceId: 'd', tags: [], isBanned: false, banReason: '' });
            await db.collection('authIndex').doc('uid-legacy').set({ username: 'legacy' });

            await db.collection('rooms').doc('sala1').set({ password: HASH_A, createdBy: 'alice', hostUid: 'uid-alice', participants: ['alice', 'carol', 'dave'], typing: [] });
            await db.collection('rooms').doc('sala1').collection('messages').doc('m1').set({ type: 'text', text: 'oi', sender: 'alice', senderUid: 'uid-alice', deviceId: 'd', roomKey: 'sala1', timestamp: new Date(), deleted: false });
        });
    }

    await t('Permissão 1', async () => {
        await seed();
        const carol = testEnv.authenticatedContext('uid-carol').firestore();
        await assertSucceeds(carol.collection('users').doc('alice').update({ pin: HASH_C }));
    });

    await t('Permissão 2', async () => {
        await seed();
        const dave = testEnv.authenticatedContext('uid-dave').firestore();
        await assertFails(dave.collection('users').doc('alice').update({ pin: HASH_B }));
    });

    await t('Permissão 3', async () => {
        await seed();
        const alice = testEnv.authenticatedContext('uid-alice').firestore();
        await assertFails(alice.collection('users').doc('alice').update({ pin: HASH_B }));
    });

    await t('Permissão 4', async () => {
        await seed();
        const carol = testEnv.authenticatedContext('uid-carol').firestore();
        await assertSucceeds(carol.collection('rooms').doc('sala1').update({ participants: ['alice', 'dave'] }));
    });

    await t('Permissão 5', async () => {
        await seed();
        const dave = testEnv.authenticatedContext('uid-dave').firestore();
        await assertFails(dave.collection('rooms').doc('sala1').update({ participants: ['alice', 'dave'] }));
    });

    await t('Permissão 6', async () => {
        await seed();
        const dave = testEnv.authenticatedContext('uid-dave').firestore();
        await assertSucceeds(dave.collection('users').doc('alice').update({ isBanned: true, banReason: 'teste' }));
    });

    await t('Permissão 7', async () => {
        await seed();
        const dave = testEnv.authenticatedContext('uid-dave').firestore();
        await assertFails(dave.collection('users').doc('carol').update({ isBanned: true, banReason: 'teste' }));
        await assertFails(dave.collection('users').doc('erin').update({ isBanned: true, banReason: 'teste' }));
    });

    await t('Permissão 8', async () => {
        await seed();
        const carol = testEnv.authenticatedContext('uid-carol').firestore();
        await assertSucceeds(carol.collection('users').doc('erin').update({ isBanned: true, banReason: 'teste' }));
    });

    await t('Permissão 9', async () => {
        await seed();
        const alice = testEnv.authenticatedContext('uid-alice').firestore();
        await assertFails(alice.collection('users').doc('dave').update({ isBanned: true, banReason: 'x' }));
    });

    await t('Permissão 10', async () => {
        await seed();
        const dave = testEnv.authenticatedContext('uid-dave').firestore();
        await assertFails(dave.collection('users').doc('alice').update({ isBanned: true, banReason: 'x', tags: ['VIP'] }));
    });

    await t('Permissão 11', async () => {
        await seed();
        const dave = testEnv.authenticatedContext('uid-dave').firestore();
        await assertSucceeds(dave.collection('rooms').doc('sala1').collection('messages').doc('m1').set({ deleted: true }, { merge: true }));
    });

    await t('Permissão 12', async () => {
        await seed();
        const alice2 = testEnv.authenticatedContext('uid-legacy').firestore();
        await assertFails(alice2.collection('rooms').doc('sala1').collection('messages').doc('m1').set({ deleted: true }, { merge: true }));
    });

    async function sendViaTx(ctxDb, username, uid, text) {
        return ctxDb.runTransaction(async (tx) => {
            const msgRef = ctxDb.collection('rooms').doc('sala1').collection('messages').doc();
            tx.set(msgRef, { type: 'text', text, sender: username, senderUid: uid, deviceId: 'd', roomKey: 'sala1', timestamp: ST, deleted: false });
            tx.update(ctxDb.collection('users').doc(username), { lastMsgAt: ST });
        });
    }

    await t('Permissão 13', async () => {
        await seed();
        const alice = testEnv.authenticatedContext('uid-alice').firestore();
        await assertSucceeds(sendViaTx(alice, 'alice', 'uid-alice', 'rapido-1'));
        await assertFails(sendViaTx(alice, 'alice', 'uid-alice', 'rapido-2'));
    });

    await t('Permissão 14', async () => {
        await seed();
        const alice = testEnv.authenticatedContext('uid-alice').firestore();
        await assertSucceeds(sendViaTx(alice, 'alice', 'uid-alice', 'devagar-1'));
        await new Promise(r => setTimeout(r, 500));
        await assertSucceeds(sendViaTx(alice, 'alice', 'uid-alice', 'devagar-2'));
    });

    await t('Permissão 15', async () => {
        await seed();
        const legacy = testEnv.authenticatedContext('uid-legacy').firestore();
        await assertSucceeds(sendViaTx(legacy, 'legacy', 'uid-legacy', 'primeira'));
    });

    await t('Permissão 16', async () => {
        await seed();
        const alice = testEnv.authenticatedContext('uid-alice').firestore();
        await assertSucceeds(sendViaTx(alice, 'alice', 'uid-alice', 'texto-1'));
        await assertSucceeds(alice.collection('rooms').doc('sala1').collection('messages').add({ type: 'image', url: 'data:image/png;base64,abc', sender: 'alice', senderUid: 'uid-alice', deviceId: 'd', roomKey: 'sala1', timestamp: ST, deleted: false }));
    });

    console.log(`\n${passed} passou, ${failed} falhou`);
    if (failed > 0) {
        console.log('Falharam:', failures.join(', '));
    }
    await testEnv.cleanup();
    process.exit(failed > 0 ? 1 : 0);
}

main().catch(e => { console.error(e); process.exit(1); });
