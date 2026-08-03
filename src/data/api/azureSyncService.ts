import { CosmosClient } from '@azure/cosmos';
import { BlobServiceClient } from '@azure/storage-blob';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface AzureConfig {
  cosmosEndpoint: string;
  cosmosKey: string;
  databaseId: string;
  containerId: string;
  blobConnectionString: string;
  blobContainerName: string;
}

export interface SyncQueueItem {
  id: string;
  type: 'trip_update' | 'incident' | 'evidence' | 'status_change';
  payload: Record<string, unknown>;
  timestamp: string;
  retries: number;
  synced: boolean;
}

class AzureSyncService {
  private readonly cosmosClient: CosmosClient;
  private readonly blobClient: BlobServiceClient;
  private readonly config: AzureConfig;
  private syncInterval: NodeJS.Timeout | null = null;

  constructor(config: AzureConfig) {
    this.config = config;
    this.cosmosClient = new CosmosClient({
      endpoint: config.cosmosEndpoint,
      key: config.cosmosKey
    });
    this.blobClient = BlobServiceClient.fromConnectionString(config.blobConnectionString);
  }

  startAutoSync(intervalMs = 30000) {
    this.syncInterval = setInterval(() => {
      this.processSyncQueue();
    }, intervalMs);
  }

  stopAutoSync() {
    if (this.syncInterval) {
      clearInterval(this.syncInterval);
      this.syncInterval = null;
    }
  }

  async queueForSync(item: Omit<SyncQueueItem, 'id' | 'timestamp' | 'retries' | 'synced'>) {
    const queueItem: SyncQueueItem = {
      ...item,
      id: `sync_${Date.now()}_${Math.random().toString(36).slice(2, 11)}`,
      timestamp: new Date().toISOString(),
      retries: 0,
      synced: false
    };
    const queue = await this.getSyncQueue();
    queue.push(queueItem);
    await AsyncStorage.setItem('smt_sync_queue', JSON.stringify(queue));
    this.processSyncQueue();
  }

  async processSyncQueue() {
    try {
      const queue = await this.getSyncQueue();
      const pending = queue.filter((item) => !item.synced && item.retries < 5);

      for (const item of pending) {
        try {
          await this.syncItem(item);
          item.synced = true;
        } catch {
          item.retries += 1;
        }
      }

      await AsyncStorage.setItem('smt_sync_queue', JSON.stringify(queue));
    } catch (error) {
      console.error('Error processing sync queue:', error);
    }
  }

  private async getSyncQueue(): Promise<SyncQueueItem[]> {
    const stored = await AsyncStorage.getItem('smt_sync_queue');
    return stored ? (JSON.parse(stored) as SyncQueueItem[]) : [];
  }

  private async syncItem(item: SyncQueueItem) {
    const { database } = await this.cosmosClient.databases.createIfNotExists({
      id: this.config.databaseId
    });
    const { container } = await database.containers.createIfNotExists({
      id: this.config.containerId
    });
    await container.items.upsert({
      id: item.id,
      ...item.payload,
      _syncTimestamp: item.timestamp,
      _syncType: item.type
    });
  }

  async uploadFile(blobName: string, _fileUri: string, _contentType: string): Promise<string> {
    const containerClient = this.blobClient.getContainerClient(this.config.blobContainerName);
    await containerClient.createIfNotExists();
    const blockBlobClient = containerClient.getBlockBlobClient(blobName);

    return blockBlobClient.url;
  }

  async fetchOperatorData(operatorId: string): Promise<Record<string, unknown>[]> {
    const { database } = await this.cosmosClient.databases.createIfNotExists({
      id: this.config.databaseId
    });
    const { container } = await database.containers.createIfNotExists({
      id: this.config.containerId
    });
    const { resources } = await container.items
      .query({
        query: 'SELECT * FROM c WHERE c.operatorId = @operatorId',
        parameters: [{ name: '@operatorId', value: operatorId }]
      })
      .fetchAll();

    return resources as Record<string, unknown>[];
  }
}

let instance: AzureSyncService | null = null;

export const initializeAzureSync = (config: AzureConfig) => {
  instance = new AzureSyncService(config);
};

export const getAzureSyncService = (): AzureSyncService => {
  if (!instance) {
    throw new Error('AzureSyncService no inicializado');
  }

  return instance;
};
