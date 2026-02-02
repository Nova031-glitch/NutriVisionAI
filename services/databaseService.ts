
import { UserProfile, FoodAnalysisResult } from "../types";

const DB_NAME = "NutriVisionDB";
const DB_VERSION = 1;
const STORES = {
  PROFILE: "profile",
  SCANS: "scans",
  MEALS: "meals"
};

export class DatabaseService {
  private db: IDBDatabase | null = null;

  async init(): Promise<void> {
    return new Promise((resolve, reject) => {
      const request = indexedDB.open(DB_NAME, DB_VERSION);

      request.onupgradeneeded = (event) => {
        const db = (event.target as IDBOpenDBRequest).result;
        if (!db.objectStoreNames.contains(STORES.PROFILE)) {
          db.createObjectStore(STORES.PROFILE);
        }
        if (!db.objectStoreNames.contains(STORES.SCANS)) {
          db.createObjectStore(STORES.SCANS, { keyPath: "id", autoIncrement: true });
        }
        if (!db.objectStoreNames.contains(STORES.MEALS)) {
          db.createObjectStore(STORES.MEALS, { keyPath: "id", autoIncrement: true });
        }
      };

      request.onsuccess = (event) => {
        this.db = (event.target as IDBOpenDBRequest).result;
        resolve();
      };

      request.onerror = () => reject("Failed to open IndexedDB");
    });
  }

  // Profile Operations
  async saveProfile(profile: UserProfile): Promise<void> {
    return this.put(STORES.PROFILE, profile, "user_profile");
  }

  async getProfile(): Promise<UserProfile | null> {
    return this.get(STORES.PROFILE, "user_profile");
  }

  // Scan Operations
  async saveScan(scan: FoodAnalysisResult): Promise<number> {
    const scanWithId = { ...scan, id: Date.now() + Math.random() };
    return this.add(STORES.SCANS, scanWithId);
  }

  async getScans(): Promise<FoodAnalysisResult[]> {
    return this.getAll(STORES.SCANS);
  }

  async deleteScan(id: number): Promise<void> {
    return this.delete(STORES.SCANS, id);
  }

  // Meal Log Operations
  async saveMeal(meal: FoodAnalysisResult): Promise<number> {
    const mealWithId = { ...meal, id: Date.now() + Math.random() };
    return this.add(STORES.MEALS, mealWithId);
  }

  async getMeals(): Promise<FoodAnalysisResult[]> {
    return this.getAll(STORES.MEALS);
  }

  async deleteMeal(id: number): Promise<void> {
    return this.delete(STORES.MEALS, id);
  }

  // Generic Helpers
  private async get(storeName: string, key: string): Promise<any> {
    return new Promise((resolve) => {
      if (!this.db) return resolve(null);
      const transaction = this.db.transaction(storeName, "readonly");
      const store = transaction.objectStore(storeName);
      const request = store.get(key);
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => resolve(null);
    });
  }

  private async put(storeName: string, data: any, key?: string): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject("DB not initialized");
      const transaction = this.db.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);
      const request = key ? store.put(data, key) : store.put(data);
      request.onsuccess = () => resolve();
      request.onerror = () => reject("Failed to put data");
    });
  }

  private async add(storeName: string, data: any): Promise<number> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject("DB not initialized");
      const transaction = this.db.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);
      const request = store.add(data);
      request.onsuccess = () => resolve(request.result as number);
      request.onerror = () => reject("Failed to add data");
    });
  }

  private async getAll(storeName: string): Promise<any[]> {
    return new Promise((resolve) => {
      if (!this.db) return resolve([]);
      const transaction = this.db.transaction(storeName, "readonly");
      const store = transaction.objectStore(storeName);
      const request = store.getAll();
      request.onsuccess = () => resolve(request.result || []);
      request.onerror = () => resolve([]);
    });
  }

  private async delete(storeName: string, key: any): Promise<void> {
    return new Promise((resolve, reject) => {
      if (!this.db) return reject("DB not initialized");
      const transaction = this.db.transaction(storeName, "readwrite");
      const store = transaction.objectStore(storeName);
      const request = store.delete(key);
      request.onsuccess = () => resolve();
      request.onerror = () => reject("Failed to delete data");
    });
  }

  async clearAll(): Promise<void> {
    if (!this.db) return;
    const stores = [STORES.PROFILE, STORES.SCANS, STORES.MEALS];
    const transaction = this.db.transaction(stores, "readwrite");
    stores.forEach(s => transaction.objectStore(s).clear());
  }

  async exportData(): Promise<string> {
    const profile = await this.getProfile();
    const scans = await this.getScans();
    const meals = await this.getMeals();
    return JSON.stringify({ profile, scans, meals }, null, 2);
  }

  async importData(json: string): Promise<void> {
    const data = JSON.parse(json);
    if (data.profile) await this.saveProfile(data.profile);
    if (data.scans) {
      for (const scan of data.scans) await this.saveScan(scan);
    }
    if (data.meals) {
      for (const meal of data.meals) await this.saveMeal(meal);
    }
  }
}

export const dbService = new DatabaseService();
