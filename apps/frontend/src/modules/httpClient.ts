import { HTTPError } from '@volverjs/data'
import { createHttpClient } from '@volverjs/data/vue'
import { useAlert } from '@volverjs/ui-vue/composables'
import { i18n } from 'i18n'
import type { AppModule, ProblemJson } from '~/types'

function isAlertProblem(
    body: unknown,
): body is Pick<ProblemJson, 'type' | 'title'> {
    return (
        typeof body === 'object' &&
        body !== null &&
        'type' in body &&
        typeof body.type === 'string' &&
        'title' in body &&
        typeof body.title === 'string'
    )
}

export const httpClient = createHttpClient({
    prefix: import.meta.env.VITE_BACKEND_URL,
    retry: 2,
    credentials: 'include',
    hooks: {
        // Only the final failure should trigger an alert, not each retry.
        beforeError: [
            ({ request, error }) => {
                if (!(error instanceof HTTPError)) {
                    return error
                }

                const { data } = error
                const { status, headers } = error.response
                // The auth guard handles 401s. Pages handle other failed reads
                // in place, except for permission and server errors.
                if (
                    (status === 403 ||
                        status >= 500 ||
                        (request.method !== 'GET' && status !== 401)) &&
                    headers
                        .get('content-type')
                        ?.includes('application/problem+json') &&
                    isAlertProblem(data)
                ) {
                    const { addAlert } = useAlert()
                    const key = `problems.${data.type.split('/').pop()}`
                    addAlert({
                        id: data.type,
                        title: i18n.global.t('message.error'),
                        content: i18n.global.te(key)
                            ? i18n.global.t(key)
                            : data.title,
                        modifiers: 'danger',
                    })
                }
                return error
            },
        ],
    },
})

/*
 * Setup @volverjs/data HttpClient
 * https://github.com/volverjs/data
 */
export const install: AppModule = ({ app }) => {
    app.use(httpClient)
}
