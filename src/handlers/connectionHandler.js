const { addClient } = require('../services/clientService')
const { handleMessage } = require('./messageHandler')
const { handleClose } = require('./closeHandler')

function handleConnection(ws) {
    const clientInfo = addClient(ws)

    console.log('👤 Player connected');
    console.log(`New Connection assigned id: ${clientInfo.id}, Name: ${clientInfo.name}`)

    // ✅ ตั้งค่า isAlive เป็น true และรับ pong จาก client
    ws.isAlive = true;
    ws.on('pong', () => {
        ws.isAlive = true; // ถ้า client ตอบ pong → ถือว่ายังออนไลน์
    });

    ws.on('message', (message) => handleMessage(ws, message))
    ws.on('close', () => handleClose(ws));

    ws.send(JSON.stringify({ action: 'client_set', message: clientInfo }))
}

module.exports = { handleConnection }