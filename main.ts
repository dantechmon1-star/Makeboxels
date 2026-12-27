const COLS = 80
const ROWS = 60
const EMPTY = 0
const SAND = 1
const WATER = 2
const STONE = 3
const FIRE = 4
const WOOD = 5
const HEAD = 6
const BODY = 7
const NUKE = 8
const COLORS = [15, 5, 8, 11, 2, 14, 13, 7, 4]
const MENU_NAMES = ["ERASER", "SAND", "WATER", "STONE", "FIRE", "WOOD", "PEOPLE", "NUKE"]
const MENU_IDS = [EMPTY, SAND, WATER, STONE, FIRE, WOOD, HEAD, NUKE]
let grid: number[] = []
let updated: boolean[] = []
for (let i = 0; i < COLS * ROWS; i++) {
    grid.push(EMPTY)
    updated.push(false)
}
let canvas = image.create(COLS, ROWS)
let display = sprites.create(image.create(160, 120), SpriteKind.Player)
display.setPosition(80, 60)
let cursorX = 40
let cursorY = 15
let currentMenuIdx = 1
let currentElement = SAND
let brushSize = 2
let menuOpen = false
let menuCursor = 1
function getIndex(x: number, y: number): number { return y * COLS + x }
function inBounds(x: number, y: number): boolean { return x >= 0 && x < COLS && y >= 0 && y < ROWS }
function getCell(x: number, y: number): number { return inBounds(x, y) ? grid[getIndex(x, y)] : STONE }
function setCell(x: number, y: number, type: number) {
    if (!inBounds(x, y)) return
    let idx = getIndex(x, y)
    grid[idx] = type
    updated[idx] = true
}
function swapCells(x1: number, y1: number, x2: number, y2: number) {
    let t1 = getCell(x1, y1)
    setCell(x1, y1, getCell(x2, y2))
    setCell(x2, y2, t1)
}
function spawnPerson(x: number, y: number) {
    if (getCell(x, y) == EMPTY && getCell(x, y + 1) == EMPTY) {
        setCell(x, y, HEAD)
        setCell(x, y + 1, BODY)
    }
}
function detonateNuke(cx: number, cy: number) {
    scene.cameraShake(6, 500)
    let radius = 18
    for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
            let distSq = dx * dx + dy * dy
            if (distSq <= radius * radius && inBounds(cx + dx, cy + dy)) {
                if (distSq < (radius - 4) * (radius - 4)) {
                    setCell(cx + dx, cy + dy, Math.percentChance(45) ? FIRE : EMPTY)
                } else if (Math.percentChance(75)) {
                    setCell(cx + dx, cy + dy, FIRE)
                }
            }
        }
    }
}
controller.menu.onEvent(ControllerButtonEvent.Pressed, function () {
    menuOpen = !menuOpen
    if (menuOpen) menuCursor = currentMenuIdx
})
controller.up.onEvent(ControllerButtonEvent.Pressed, function () { if (menuOpen) menuCursor = (menuCursor - 2 + MENU_NAMES.length) % MENU_NAMES.length })
controller.down.onEvent(ControllerButtonEvent.Pressed, function () { if (menuOpen) menuCursor = (menuCursor + 2) % MENU_NAMES.length })
controller.left.onEvent(ControllerButtonEvent.Pressed, function () { if (menuOpen) menuCursor = (menuCursor - 1 + MENU_NAMES.length) % MENU_NAMES.length })
controller.right.onEvent(ControllerButtonEvent.Pressed, function () { if (menuOpen) menuCursor = (menuCursor + 1) % MENU_NAMES.length })
controller.A.onEvent(ControllerButtonEvent.Pressed, function () {
    if (menuOpen) {
        currentMenuIdx = menuCursor
        currentElement = MENU_IDS[currentMenuIdx]
        menuOpen = false
    } else if (currentElement == HEAD) {
        spawnPerson(cursorX, cursorY)
    } else if (currentElement == NUKE) {
        setCell(cursorX, cursorY, NUKE)
    }
})
controller.B.onEvent(ControllerButtonEvent.Pressed, function () {
    if (menuOpen) {
        menuOpen = false
    } else {
        currentMenuIdx = (currentMenuIdx + 1) % MENU_NAMES.length
        currentElement = MENU_IDS[currentMenuIdx]
    }
})
function handleInput() {
    if (menuOpen) return
    if (controller.left.isPressed()) cursorX = Math.max(0, cursorX - 1)
    if (controller.right.isPressed()) cursorX = Math.min(COLS - 1, cursorX + 1)
    if (controller.up.isPressed()) cursorY = Math.max(0, cursorY - 1)
    if (controller.down.isPressed()) cursorY = Math.min(ROWS - 1, cursorY + 1)
    if (controller.A.isPressed() && currentElement != HEAD && currentElement != NUKE) {
        for (let dy = -brushSize; dy <= brushSize; dy++) {
            for (let dx = -brushSize; dx <= brushSize; dx++) {
                if (Math.percentChance(75) || currentElement == STONE || currentElement == WOOD || currentElement == EMPTY) {
                    setCell(cursorX + dx, cursorY + dy, currentElement)
                }
            }
        }
    }
}
function updateSimulation() {
    if (menuOpen) return
    for (let i = 0; i < updated.length; i++) updated[i] = false
    for (let y = ROWS - 1; y >= 0; y--) {
        let leftToRight = Math.percentChance(50)
        for (let i = 0; i < COLS; i++) {
            let x = leftToRight ? i : (COLS - 1 - i)
            let idx = getIndex(x, y)
            if (updated[idx]) continue
            let type = grid[idx]
            if (type == EMPTY || type == STONE || type == WOOD) continue
            if (type == SAND) {
                let below = getCell(x, y + 1)
                let dir = Math.percentChance(50) ? 1 : -1
                if (below == EMPTY || below == WATER) swapCells(x, y, x, y + 1)
                else if (getCell(x + dir, y + 1) == EMPTY || getCell(x + dir, y + 1) == WATER) swapCells(x, y, x + dir, y + 1)
                else if (getCell(x - dir, y + 1) == EMPTY || getCell(x - dir, y + 1) == WATER) swapCells(x, y, x - dir, y + 1)
            } else if (type == WATER) {
                let dir = Math.percentChance(50) ? 1 : -1
                if (getCell(x, y + 1) == EMPTY) swapCells(x, y, x, y + 1)
                else if (getCell(x + dir, y + 1) == EMPTY) swapCells(x, y, x + dir, y + 1)
                else if (getCell(x - dir, y + 1) == EMPTY) swapCells(x, y, x - dir, y + 1)
                else if (getCell(x + dir, y) == EMPTY) swapCells(x, y, x + dir, y)
                else if (getCell(x - dir, y) == EMPTY) swapCells(x, y, x - dir, y)
            } else if (type == FIRE) {
                if (Math.percentChance(15)) { setCell(x, y, EMPTY); continue }
                let nx = x + randint(-1, 1)
                let ny = y + randint(-1, 1)
                let neighbor = getCell(nx, ny)
                if ((neighbor == WOOD || neighbor == HEAD || neighbor == BODY) && Math.percentChance(25)) setCell(nx, ny, FIRE)
                else if (neighbor == WATER) { setCell(x, y, EMPTY); continue }
                if (getCell(x, y - 1) == EMPTY && Math.percentChance(60)) swapCells(x, y, x, y - 1)
            } else if (type == BODY) {
                let hasHead = (getCell(x, y - 1) == HEAD)
                let below = getCell(x, y + 1)
                if (below == EMPTY || below == WATER) {
                    swapCells(x, y, x, y + 1)
                    if (hasHead) swapCells(x, y - 1, x, y)
                    continue
                }
                if (Math.percentChance(20)) {
                    let dir = Math.percentChance(50) ? 1 : -1
                    let sideBody = getCell(x + dir, y)
                    let sideHead = getCell(x + dir, y - 1)
                    if ((sideBody == EMPTY || sideBody == WATER) && (!hasHead || sideHead == EMPTY || sideHead == WATER)) {
                        swapCells(x, y, x + dir, y)
                        if (hasHead) swapCells(x, y - 1, x + dir, y - 1)
                    } else if (getCell(x + dir, y - 1) == EMPTY && (!hasHead || getCell(x + dir, y - 2) == EMPTY)) {
                        swapCells(x, y, x + dir, y - 1)
                        if (hasHead) swapCells(x, y - 1, x + dir, y - 2)
                    }
                }
            } else if (type == HEAD) {
                if (getCell(x, y + 1) != BODY) {
                    let below = getCell(x, y + 1)
                    if (below == EMPTY || below == WATER) swapCells(x, y, x, y + 1)
                }
            } else if (type == NUKE) {
                if (getCell(x, y + 1) == EMPTY) swapCells(x, y, x, y + 1)
                else detonateNuke(x, y)
            }
        }
    }
}
function render() {
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) canvas.setPixel(x, y, COLORS[grid[getIndex(x, y)]])
    }
    if (!menuOpen) {
        if (currentElement == HEAD || currentElement == NUKE) canvas.setPixel(cursorX, cursorY, 1)
        else canvas.drawRect(cursorX - brushSize, cursorY - brushSize, brushSize * 2 + 1, brushSize * 2 + 1, 1)
    }
    let out = display.image
    for (let y = 0; y < ROWS; y++) {
        for (let x = 0; x < COLS; x++) {
            let c = canvas.getPixel(x, y)
            out.setPixel(x * 2, y * 2, c)
            out.setPixel(x * 2 + 1, y * 2, c)
            out.setPixel(x * 2, y * 2 + 1, c)
            out.setPixel(x * 2 + 1, y * 2 + 1, c)
        }
    }
    out.print(MENU_NAMES[currentMenuIdx], 2, 2, 1)
    if (menuOpen) {
        let boxX = 14
        let boxY = 22
        let boxW = 132
        let boxH = 76
        out.fillRect(boxX, boxY, boxW, boxH, 15)
        out.drawRect(boxX, boxY, boxW, boxH, 1)
        out.print("SELECT ELEMENT", boxX + 24, boxY + 5, 1)
        out.drawLine(boxX + 4, boxY + 15, boxX + boxW - 5, boxY + 15, 11)
        for (let i = 0; i < MENU_NAMES.length; i++) {
            let col = i % 2
            let row = Math.idiv(i, 2)
            let itemX = boxX + 6 + col * 62
            let itemY = boxY + 20 + row * 13
            if (i == menuCursor) out.fillRect(itemX - 2, itemY - 2, 58, 11, 12)
            out.fillRect(itemX, itemY, 6, 6, COLORS[MENU_IDS[i]])
            out.drawRect(itemX, itemY, 6, 6, 1)
            out.print(MENU_NAMES[i], itemX + 9, itemY - 1, i == menuCursor ? 1 : 9)
        }
    }
}
game.onUpdate(function () {
    handleInput()
    updateSimulation()
    render()
})
