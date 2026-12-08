import { setTimeout } from 'node:timers/promises';
import express from 'express';
import argon2 from 'argon2';
import prexit from 'prexit';
import sql from './sql';
import shift from 'postgres-shift';
import type { Response, Request } from 'express';
import path from 'path';
import morgan from 'morgan';
import cookieParser from 'cookie-parser';
import bodyParser from 'body-parser';
import { fileExists } from './fs';
import { port, repoRoot, frontendBasePath } from './variables';
import { sessionMiddleware } from './session';
import { api } from './routes/api';

async function init() {
    for (let i=3; i>0; i--) {
        try {
            await sql`SELECT 1;`;
            console.log('Connection successful');
            i=0;
        } catch(err) {
            console.error('Error connecting to database. Retrying...');
            await setTimeout(1000);
        }
    }

    console.log('----- Starting DB migration -------');

    shift({ 
        sql,
        path: path.join(repoRoot, 'backend/migrations'),
        before: ({ migration_id, name }) => {
            console.log('Running DB migration', migration_id, name);
        },
    }).then(() => {
        console.log('----- DB migration complete --------');
    });

    const result = await sql`SELECT email from users`;

    if (result.count === 0) {
        function generateRandomString(length: number) {
          const chars = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789';
          let result = '';
          for (let i = 0; i < length; i++) {
            result += chars.charAt(Math.floor(Math.random() * chars.length));
          }
          return result;
        }

        const password = process.env.SA_PASSWORD || generateRandomString(16);

        console.log(`Creating Super Admin with password ${password}`);

        const hashedPassword = await argon2.hash(password);

        const result = await sql`INSERT INTO users (email, password, has_admin, data_limit) VALUES (
            'hey@kayfab.me',
            ${hashedPassword},
            true,
            2147483647
        )`;

    }
}

init().catch((err) => {
    console.error('Error initializing database', err);
    process.exit(1);
}).then(async () => {
    const app = express();

    app.use(morgan('tiny'));
    app.use(cookieParser());
    app.use(bodyParser.json());
    app.use(sessionMiddleware());
    app.use((req, res, next) => {
        try {
            next();
        } catch(err) {
            console.error(`Internal Server Error: ${err}`);
            res.status(500).send('Internal Server Error');
        }
    });

    app.get('/', (req, res) => {
        res.sendFile(path.join(frontendBasePath, 'index.html'));
    });

    app.use('/api', api);

    app.get('*', async (req, res) => {
        const filePath = path.join(frontendBasePath, req.path);
        if (await fileExists(filePath)) {
            res.sendFile(filePath);
        } else {
            if (req.accepts('html')) {
                res.redirect('/');
            } else {
                res.status(404).send('Not found');
            }
        }
    });

    app.listen(port, () => {
        console.log('App started');
    });

    prexit(async () => {
      await sql.end({ timeout: 5 })
    })
});
