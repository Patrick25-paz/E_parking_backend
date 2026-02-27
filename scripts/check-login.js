/* eslint-disable no-console */
require('dotenv').config()

const { PrismaClient } = require('@prisma/client')
const { PrismaPg } = require('@prisma/adapter-pg')
const { Pool } = require('pg')
const bcrypt = require('bcrypt')

async function main() {
    const connectionString = process.env.DATABASE_URL
    if (!connectionString) throw new Error('Missing DATABASE_URL')

    const pool = new Pool({
        connectionString,
        ssl: process.env.DATABASE_SSL === 'true'
            ? { rejectUnauthorized: process.env.DATABASE_SSL_REJECT_UNAUTHORIZED === 'true' }
            : undefined,
    })

    const prisma = new PrismaClient({ adapter: new PrismaPg(pool) })

    const email = 'manager@eparking.test'
    const plain = 'Manager@123'

    const user = await prisma.user.findUnique({ where: { email } })
    console.log('userExists:', Boolean(user))
    if (user) {
        console.log('role:', user.role)
        console.log('email:', user.email)
        const ok = await bcrypt.compare(plain, user.password)
        console.log('passwordMatches:', ok)
    }

    await prisma.$disconnect()
    await pool.end()
}

main().catch((e) => {
    console.error(e)
    process.exitCode = 1
})
