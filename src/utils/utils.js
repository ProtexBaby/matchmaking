const clients = new Map(); // เก็บข้อมูล Client ที่เชื่อมต่อ
let rooms = [] // เก็บข้อมูล Room ทั้งหมด

function generateId() {
    return Math.random().toString(36).substr(2, 9);
}

module.exports = {
    generateId,
    clients,
    rooms,
}