package com.carl.onlineems.config;

import org.springframework.context.MessageSource;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.support.ResourceBundleMessageSource;

@Configuration
public class MessageConfig {

    /**
     * Tells Spring where to find our messages file
     * and how to handle encoding
     *
     * ResourceBundleMessageSource reads from
     * src/main/resources/messages.properties
     */
    @Bean
    public MessageSource messageSource() {
        ResourceBundleMessageSource source =
                new ResourceBundleMessageSource();

        // Points to messages.properties in resources folder
        source.setBasename("messages");

        // UTF-8 handles special characters like ₱, é, ñ
        source.setDefaultEncoding("UTF-8");

        // If key not found — return the key itself instead of throwing
        // e.g. "error.employee.notfound" instead of crashing
        source.setUseCodeAsDefaultMessage(true);

        return source;
    }
}