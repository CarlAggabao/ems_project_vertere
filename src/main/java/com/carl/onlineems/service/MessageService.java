package com.carl.onlineems.service;

import org.springframework.context.MessageSource;
import org.springframework.context.i18n.LocaleContextHolder;
import org.springframework.stereotype.Service;

@Service
public class MessageService {

    private final MessageSource messageSource;

    public MessageService(MessageSource messageSource) {
        this.messageSource = messageSource;
    }

    /**
     * Get a message by key with no parameters
     * e.g. get("error.employee.underage")
     * → "Employee must be at least 18 years old."
     */
    public String get(String key) {
        return messageSource.getMessage(
                key,
                null,
                // LocaleContextHolder gets the current request's locale
                // This is what enables i18n in the future
                LocaleContextHolder.getLocale()
        );
    }

    /**
     * Get a message by key with parameters
     * e.g. get("error.employee.notfound", 5)
     * → "Employee not found with id: 5"
     *
     * {0} in properties file gets replaced by params[0]
     * {1} gets replaced by params[1] and so on
     */
    public String get(String key, Object... params) {
        return messageSource.getMessage(
                key,
                params,
                LocaleContextHolder.getLocale()
        );
    }
}