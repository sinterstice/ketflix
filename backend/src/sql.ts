import postgres from 'postgres';

const sql = postgres({
    database: 'ketflix',
    user: 'ketflix',
    password: process.env.POSTGRES_PASSWORD,
    host: process.env.POSTGRES_HOST,
    port: parseInt(process.env.POSTGRES_PORT || '')
});

export default sql;
