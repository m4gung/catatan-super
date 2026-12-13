#import <Foundation/Foundation.h>
#import <LocalAuthentication/LocalAuthentication.h>
#import <Security/Security.h>
#include <string.h>

static NSString *const kServiceName = @"com.supernotes.vault";
static NSString *const kAccountName = @"touchid-master";

static NSMutableDictionary *base_keychain_query(void) {
    NSMutableDictionary *query = [NSMutableDictionary dictionary];
    query[(__bridge id)kSecClass] = (__bridge id)kSecClassGenericPassword;
    query[(__bridge id)kSecAttrService] = kServiceName;
    query[(__bridge id)kSecAttrAccount] = kAccountName;
    return query;
}

static int evaluate_touch_id(NSString *reason) {
    LAContext *context = [[LAContext alloc] init];
    NSError *authError = nil;
    if (![context canEvaluatePolicy:LAPolicyDeviceOwnerAuthenticationWithBiometrics error:&authError]) {
        return -1;
    }

    __block int result = -2;
    dispatch_semaphore_t sema = dispatch_semaphore_create(0);
    [context evaluatePolicy:LAPolicyDeviceOwnerAuthenticationWithBiometrics
            localizedReason:reason
                      reply:^(BOOL success, NSError * _Nullable error) {
        (void)error;
        result = success ? 0 : -2;
        dispatch_semaphore_signal(sema);
    }];
    dispatch_semaphore_wait(sema, DISPATCH_TIME_FOREVER);
    return result;
}

int sn_touch_id_available(void) {
    @autoreleasepool {
        LAContext *context = [[LAContext alloc] init];
        NSError *error = nil;
        BOOL ok = [context canEvaluatePolicy:LAPolicyDeviceOwnerAuthenticationWithBiometrics error:&error];
        return ok ? 1 : 0;
    }
}

int sn_touch_id_has_secret(void) {
    @autoreleasepool {
        NSMutableDictionary *query = base_keychain_query();
        query[(__bridge id)kSecReturnAttributes] = @YES;
        query[(__bridge id)kSecMatchLimit] = (__bridge id)kSecMatchLimitOne;
        OSStatus status = SecItemCopyMatching((__bridge CFDictionaryRef)query, NULL);
        return (status == errSecSuccess) ? 1 : 0;
    }
}

int sn_touch_id_save_secret(const char *secret_utf8) {
    @autoreleasepool {
        if (!secret_utf8) return -4;
        int auth = evaluate_touch_id(@"Enable Touch ID to unlock your SuperNotes Vault");
        if (auth != 0) return auth;

        NSData *secretData = [NSData dataWithBytes:secret_utf8 length:strlen(secret_utf8)];
        NSMutableDictionary *delQuery = base_keychain_query();
        SecItemDelete((__bridge CFDictionaryRef)delQuery);

        NSMutableDictionary *addQuery = base_keychain_query();
        addQuery[(__bridge id)kSecValueData] = secretData;
        addQuery[(__bridge id)kSecAttrAccessible] = (__bridge id)kSecAttrAccessibleWhenUnlockedThisDeviceOnly;

        OSStatus status = SecItemAdd((__bridge CFDictionaryRef)addQuery, NULL);
        return (status == errSecSuccess) ? 0 : -4;
    }
}

int sn_touch_id_read_secret(const char *reason_utf8, char *out_buf, int out_buf_len) {
    @autoreleasepool {
        if (!out_buf || out_buf_len <= 1) return -4;
        NSString *reason = reason_utf8
            ? [NSString stringWithUTF8String:reason_utf8]
            : @"Unlock SuperNotes Vault";

        int auth = evaluate_touch_id(reason);
        if (auth != 0) return auth;

        NSMutableDictionary *query = base_keychain_query();
        query[(__bridge id)kSecReturnData] = @YES;
        query[(__bridge id)kSecMatchLimit] = (__bridge id)kSecMatchLimitOne;

        CFTypeRef dataRef = NULL;
        OSStatus status = SecItemCopyMatching((__bridge CFDictionaryRef)query, &dataRef);
        if (status != errSecSuccess || !dataRef) {
            return -3;
        }

        NSData *data = (__bridge_transfer NSData *)dataRef;
        if ((int)data.length >= out_buf_len) {
            return -4;
        }
        memcpy(out_buf, data.bytes, data.length);
        out_buf[data.length] = '\0';
        return 0;
    }
}

int sn_touch_id_clear_secret(void) {
    @autoreleasepool {
        NSMutableDictionary *query = base_keychain_query();
        OSStatus status = SecItemDelete((__bridge CFDictionaryRef)query);
        return (status == errSecSuccess || status == errSecItemNotFound) ? 0 : -4;
    }
}
