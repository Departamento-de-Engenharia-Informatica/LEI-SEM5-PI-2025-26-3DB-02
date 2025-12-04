// Liga o serviço OEM à sua própria base de dados (MongoDB).
import mongoose from 'mongoose';
import config from '../config';
import Logger from './logger';

export default async function mongooseLoader(): Promise<void> {
    try {
        await mongoose.connect(config.db.uri);
        Logger.info(`Connected to OEM MongoDB at ${config.db.uri}`);
    } catch (err) {
        Logger.error('Failed to connect to OEM MongoDB', { err });
        throw err;
    }
}
