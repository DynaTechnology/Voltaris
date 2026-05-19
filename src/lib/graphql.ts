import { GraphQLClient } from 'graphql-request';

const GRAPHQL_PROXY = `${import.meta.env.VITE_SUPABASE_URL}/functions/v1/graphql-proxy`;

export const client = new GraphQLClient(GRAPHQL_PROXY, {
  headers: {
    'Authorization': `Bearer ${import.meta.env.VITE_SUPABASE_ANON_KEY}`,
  },
});

export const QUERIES = {
  GET_CHARGING_STATIONS: `
    query GetChargingStations {
      ChargingStations {
        id
        pkId
        isOnline
        chargePointVendor
        chargePointModel
        firmwareVersion
        protocol
        createdAt
        updatedAt
        latestOcppMessageTimestamp
      }
    }
  `,

  GET_STATION_DETAIL: `
    query GetStationDetail($id: String!) {
      ChargingStations_by_pk(id: $id) {
        id
        pkId
        isOnline
        chargePointVendor
        chargePointModel
        chargePointSerialNumber
        firmwareVersion
        protocol
        iccid
        imsi
        meterType
        meterSerialNumber
        createdAt
        updatedAt
        latestOcppMessageTimestamp
      }
      Evses(where: { stationId: { _eq: $id } }) {
        id
        evseId
        physicalReference
        removed
        createdAt
        updatedAt
      }
      Transactions(where: { stationId: { _eq: $id } }, order_by: { createdAt: desc }) {
        id
        transactionId
        isActive
        chargingState
        evseId
        connectorId
        timeSpentCharging
        totalKwh
        totalCost
        meterStart
        startTime
        endTime
        stoppedReason
        createdAt
        updatedAt
      }
    }
  `,

  GET_TRANSACTIONS: `
    query GetTransactions {
      Transactions(order_by: { createdAt: desc }, limit: 50) {
        id
        stationId
        transactionId
        isActive
        chargingState
        evseId
        connectorId
        timeSpentCharging
        totalKwh
        totalCost
        meterStart
        startTime
        endTime
        stoppedReason
        createdAt
        updatedAt
      }
    }
  `,

  GET_TRANSACTION_DETAIL: `
    query GetTransactionDetail($id: Int!) {
      Transactions_by_pk(id: $id) {
        id
        stationId
        transactionId
        isActive
        chargingState
        evseId
        connectorId
        timeSpentCharging
        totalKwh
        totalCost
        meterStart
        startTime
        endTime
        stoppedReason
        remoteStartId
        createdAt
        updatedAt
        MeterValues(order_by: { timestamp: desc }) {
          id
          sampledValue
          timestamp
          connectorId
          createdAt
        }
        TransactionEvents(order_by: { createdAt: desc }) {
          id
          createdAt
        }
      }
    }
  `,

  GET_BOOTS: `
    query GetBoots {
      Boots {
        id
        status
        statusInfo
        lastBootTime
        heartbeatInterval
        bootRetryInterval
        createdAt
        updatedAt
      }
    }
  `,

  GET_METER_VALUES: `
    query GetMeterValues($transactionDatabaseId: Int!) {
      MeterValues(where: { transactionDatabaseId: { _eq: $transactionDatabaseId } }, order_by: { timestamp: desc }) {
        id
        sampledValue
        timestamp
        connectorId
        transactionId
        createdAt
      }
    }
  `,

  GET_STATUS_NOTIFICATIONS: `
    query GetLatestStatusNotifications {
      LatestStatusNotifications(limit: 20, order_by: { createdAt: desc }) {
        id
        createdAt
      }
    }
  `,

  GET_DASHBOARD_STATS: `
    query GetDashboardStats {
      ChargingStations {
        id
        isOnline
        chargePointVendor
      }
      Transactions(order_by: { createdAt: desc }, limit: 50) {
        id
        stationId
        transactionId
        isActive
        chargingState
        totalKwh
        totalCost
        timeSpentCharging
        startTime
        endTime
        createdAt
      }
      Evses {
        id
        stationId
        removed
      }
    }
  `,
};
