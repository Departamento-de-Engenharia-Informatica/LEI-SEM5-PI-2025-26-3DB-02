// Ligação à base de dados MongoDB do OEM

import mongoose from 'mongoose';
import config from '../config';
import Logger from './logger';

export default async function mongooseLoader(): Promise<void> {
    try {
        await mongoose.connect(config.db.mongoUri);
        Logger.info(`Connected to OEM MongoDB at ${config.db.mongoUri}`);
    } catch (err) {
        Logger.error('Failed to connect to OEM MongoDB', { err });
        throw err;
    }
}
