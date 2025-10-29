const util = require('util');
const exec = util.promisify(require('child_process').exec);
const { generateId, rooms, clients } = require("../utils/utils");
const { serverPath, port_server_start, port_server_end } = require('../utils/config');
const { getClient } = require('./clientService');

const reservedPorts = new Set();

const createRoom = async (ws, data, clientInfo) => {

    for (let port = port_server_start; port <= port_server_end; port++) {
        if (reservedPorts.has(port)) continue // ถ้ามีคนจองไว้แล้ว ข้ามไปเลย

        const free = await isPortFree(port)
        console.log('Find port: ', port)

        if (free) {
            reservedPorts.add(port)
            console.log('Found Free port:', port)

            try {
                const roomId = 'room-' + generateId()
                clientInfo.roomId = roomId
            
                const room = {
                    id: roomId,
                    name: 'room-'+clientInfo.name,
                    host: clientInfo.id,
                    port: port,
                    status: 'ready',
                    size: data.message.size,
                    members: [clientInfo]
                }
            
                rooms.push(room)
                console.log(`Room Created: ${roomId} by Host ${clientInfo.name}`)
                ws.send(JSON.stringify({ action: 'room_created', message: room, status: true}))

                await runServer(port)
            } finally {
                reservedPorts.delete(port); // ปลดล็อกเมื่อเสร็จหรือแม้จะ error
            }
        }
        break
    }
    
    console.error('No free ports found in range.');
}

function getRoom(roomId) {
    return rooms.find(room => room.id === roomId)
}

function getRoomList() {
    const roomLists = JSON.parse(JSON.stringify(rooms))
    return roomLists
}

function joinRoom(ws, roomId) {
    const room = getRoom(roomId)
    if (!room)
        return ws.send(JSON.stringify({ action: 'room_join', message: 'Room not Found', status: false }))
    if (room.status === 'Playing') 
        return ws.send(JSON.stringify({ action: 'room_join', message: 'Playing', status: false}))
    if (room.members.length >= room.size) 
        return ws.send(JSON.stringify({ action: 'room_join', message: 'Sorry, this room is currently full', status: false }))

    const client = getClient(ws)
    client.roomId = roomId
    room.members.push(client)

    console.log(`Join Room Debug -> Member size = ${room.size} Member Length = ${room.members.length}`)
    ws.send(JSON.stringify({ action: 'room_join', message: room, status: true }))
    
    const wsHost = [...clients.entries()].find(([key, value]) => value.id === room.host)[0]
    if (wsHost.readyState === wsHost.OPEN) {
        console.log('Debug Room Host Update')
        wsHost.send(JSON.stringify({ action: "room_host_update", message: room }))
    }
}

function updateRoomStatus(ws, roomId, roomStatus) {
    const room = getRoom(roomId)
    if (!room)
        return ws.send(JSON.stringify({ action: 'room_join', message: 'Room not Found', status: false }))

    room.status = roomStatus
    console.log(`Update Room Status Success`)
}

function deleteRoom(roomIndex) {
    rooms.splice(roomIndex, 1);
}

function exitRoom(ws, clientInfo) {
    console.log('Debug exit')
    const roomIndex = rooms.findIndex(room => room.id === clientInfo.roomId)
    if (roomIndex === -1) 
        return ws.send('room not found')

    const room = rooms[roomIndex];
    room.members = room.members.filter(member => member.id !== clientInfo.id);

    // if Host Exit
    if (room.host === clientInfo.id) {
        if (room.members.length > 0) {
            room.host = room.members[0].id
            console.log(`Host changed to: ${room.host}`)
            const ws = [...clients.entries()].find(([key, value]) => value.id === room.host)[0]
            if (ws.readyState === ws.OPEN) {
                console.log('Debug change host')
                ws.send(JSON.stringify({ action: "roominfo_update", message: room}))
            }
        } else {
            deleteRoom(roomIndex)
            console.log(`Room ${clientInfo.roomId} delete due to no member left`)
            return
        }
    }
    
    const clearedMember = { ...clientInfo, roomId: '' }
    clients.set(ws, clearedMember)
    console.log(`exit Room Debug -> Member size = ${room.size} Member Length = ${room.members.length}`)
}

function updateRoomListByPlayer(ws) {
    if (ws.readyState === ws.OPEN) {
        const safeRooms = rooms.map(room => ({
            id: room.id,
            name: room.name,
            port: room.port,
            status: room.status,
            size: room.size,
            members: room.members.map(member => ({
                id: member.id,
                name: member.name,
                status: member.status,
                roomId: member.roomId
            }))
        }))
        ws.send(JSON.stringify({ action: 'rooms_update', message: safeRooms}))
    }
}

function updateRoomInfoById(roomId) {
    const room = getRoom(roomId)
    if (room) {
        console.log(`Room Id -> ${room.id} Host Id -> ${room.port} Members Length -> ${room.members.length}`)
        room.members.forEach(member => {
            console.log(`Member Id -> ${member.id} Member Name -> ${member.name}`)
            const ws = [...clients.entries()].find(([key, value]) => value.id === member.id)[0]
            if (ws.readyState === ws.OPEN) {
                console.log('ws send room data')
                ws.send(JSON.stringify({ action: "roominfo_update", message: room, status: true}))
            }
        })
    }
}

function isPortFree(port) {
    return new Promise((resolve) => {
        exec(`lsof -i :${port}`, (error, stdout) => {
            resolve(stdout.trim() === '');
        });
    });
}

const runServer = async (port) => {
    const exec_command = `${serverPath} -port=${port}`
    console.log(`Running game server on port ${port}...`);

    try {
        const { stdout, stderr } = await exec(exec_command, { maxBuffer: 1024 * 2048 })

        if (stdout) console.log(`stdout:\n${stdout}`)
        if (stderr) console.log(`stderr:\n${stderr}`)

        //return port
    } catch (error) {
        console.error(`Failed to run game server on port ${port}:`, error.message)
    }
}

const killPort = async (portKill) => {
    const isFree = await isPortFree(portKill);

    if (isFree) {
        console.log(`Port ${portKill} is already free`);
        return;
    }

    const exec_command = `kill -15 \$(lsof -t -i:${portKill})`

    try {
        const { stdout, stderr } = await exec(exec_command, { maxBuffer: 1024 * 2048 })

        if (stdout) console.log(`stdout:\n${stdout}`)
        if (stderr) console.log(`stderr:\n${stderr}`)
    } catch (error) {
        console.error(`Failed to kill port ${portKill}:`, error.message)
    }
}

module.exports = { createRoom, getRoom, getRoomList, joinRoom, exitRoom, updateRoomListByPlayer, killPort, updateRoomStatus }