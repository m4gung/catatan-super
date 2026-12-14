#import <AppKit/AppKit.h>
#import <Foundation/Foundation.h>
#import <WebKit/WebKit.h>

@interface SNPdfExporter : NSObject <WKNavigationDelegate>
@property (nonatomic, strong) NSWindow *window;
@property (nonatomic, strong) WKWebView *webView;
@property (nonatomic, copy) NSString *outputPath;
@property (nonatomic, assign) dispatch_semaphore_t semaphore;
@property (nonatomic, assign) int resultCode;
@property (nonatomic, assign) BOOL finished;
@end

@implementation SNPdfExporter

- (void)startWithHtml:(NSString *)html outputPath:(NSString *)outputPath {
    self.outputPath = outputPath;
    self.resultCode = -1;
    self.finished = NO;

    NSRect frame = NSMakeRect(0, 0, 794, 1123);
    self.window = [[NSWindow alloc] initWithContentRect:frame
                                              styleMask:NSWindowStyleMaskBorderless
                                                backing:NSBackingStoreBuffered
                                                  defer:NO];
    // Prevent AppKit from over-releasing the window when closed under ARC.
    self.window.releasedWhenClosed = NO;

    WKWebViewConfiguration *config = [[WKWebViewConfiguration alloc] init];
    self.webView = [[WKWebView alloc] initWithFrame:frame configuration:config];
    self.webView.navigationDelegate = self;
    [self.window setContentView:self.webView];

    [self.webView loadHTMLString:html baseURL:nil];
}

- (void)finishWithCode:(int)code {
    if (self.finished) return;
    self.finished = YES;
    self.resultCode = code;
    [self.webView setNavigationDelegate:nil];
    [self.webView setUIDelegate:nil];
    [self.window setContentView:nil];
    [self.window orderOut:nil];
    self.webView = nil;
    self.window = nil;
    if (self.semaphore) {
        dispatch_semaphore_signal(self.semaphore);
    }
}

- (void)webView:(WKWebView *)webView didFinishNavigation:(WKNavigation *)navigation {
    (void)navigation;
    __weak typeof(self) weakSelf = self;
    dispatch_after(dispatch_time(DISPATCH_TIME_NOW, (int64_t)(0.25 * NSEC_PER_SEC)), dispatch_get_main_queue(), ^{
        __strong typeof(weakSelf) strongSelf = weakSelf;
        if (!strongSelf || strongSelf.finished) return;

        if (@available(macOS 11.0, *)) {
            WKPDFConfiguration *pdfConfig = [[WKPDFConfiguration alloc] init];
            [webView createPDFWithConfiguration:pdfConfig completionHandler:^(NSData * _Nullable pdfData, NSError * _Nullable error) {
                if (pdfData && !error) {
                    BOOL wrote = [pdfData writeToFile:strongSelf.outputPath atomically:YES];
                    [strongSelf finishWithCode:wrote ? 0 : -2];
                } else {
                    [strongSelf finishWithCode:-2];
                }
            }];
        } else {
            [strongSelf finishWithCode:-2];
        }
    });
}

- (void)webView:(WKWebView *)webView didFailNavigation:(WKNavigation *)navigation withError:(NSError *)error {
    (void)webView;
    (void)navigation;
    (void)error;
    [self finishWithCode:-3];
}

- (void)webView:(WKWebView *)webView didFailProvisionalNavigation:(WKNavigation *)navigation withError:(NSError *)error {
    (void)webView;
    (void)navigation;
    (void)error;
    [self finishWithCode:-3];
}

@end

int sn_export_html_to_pdf(const char *html_utf8, const char *output_path_utf8) {
    if (!html_utf8 || !output_path_utf8) return -1;
    NSString *html = [NSString stringWithUTF8String:html_utf8];
    NSString *outputPath = [NSString stringWithUTF8String:output_path_utf8];
    if (!html || !outputPath) return -1;

    dispatch_semaphore_t sema = dispatch_semaphore_create(0);
    __block SNPdfExporter *exporter = nil;
    __block int code = -1;

    dispatch_async(dispatch_get_main_queue(), ^{
        exporter = [[SNPdfExporter alloc] init];
        exporter.semaphore = sema;
        [exporter startWithHtml:html outputPath:outputPath];
    });

    long waitResult = dispatch_semaphore_wait(sema, dispatch_time(DISPATCH_TIME_NOW, (int64_t)(30 * NSEC_PER_SEC)));
    if (waitResult != 0) {
        dispatch_async(dispatch_get_main_queue(), ^{
            [exporter finishWithCode:-4];
        });
        return -4;
    }
    if (exporter) {
        code = exporter.resultCode;
    }
    return code;
}
